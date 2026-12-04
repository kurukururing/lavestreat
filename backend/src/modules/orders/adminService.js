import { refineFulfillment } from '@lavestreat/shared/schemas';
import { MAX_ADVANCE_DAYS, SHIPPING } from '../../config/constants.js';
import { conflict, fieldError, notFound, validationError } from '../../lib/errors.js';
import { phoneFragment } from '../../lib/phone.js';
import { prisma } from '../../lib/prisma.js';
import { checkSchedule, fromDbDate, toDbDate } from '../../lib/time.js';
import { loadCatalog } from '../catalog/service.js';
import { calculate } from './pricing.js';
import { getAdminOrder, insertOrder, prepareOrder } from './service.js';
import { planConfirm, planStatusChange } from './statusMachine.js';

const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 };

/** ADM-04: filter status dan pencarian nama/nomor/ID (AUDIT D-15), terbaru dulu. */
export async function listOrders({ status, q, page, page_size }) {
  const where = {};
  if (status) where.status = status;
  if (q) {
    const or = [{ customer_name_snapshot: { contains: q, mode: 'insensitive' } }];
    const codeFragment = q.toUpperCase().replace(/[\s-]/g, '').replace(/^LS/, '');
    if (codeFragment) or.push({ code: { contains: codeFragment } });
    const phone = phoneFragment(q);
    if (phone) or.push({ customer: { phone_e164: { contains: phone } } });
    where.OR = or;
  }
  const [total, rows] = await prisma.$transaction([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      include: { customer: { select: { phone_e164: true } } },
      orderBy: { created_at: 'desc' },
      skip: (page - 1) * page_size,
      take: page_size,
    }),
  ]);
  return { rows, total };
}

/** ADM-05: pesanan manual langsung `received` (AC-02.9). */
export async function createManualOrder(data) {
  if (data.estimated_days != null && !data.estimate_source) {
    throw fieldError('estimate_source', 'Sumber estimasi wajib diisi.');
  }
  const { phone, priced } = await prepareOrder(data);
  return insertOrder({
    data,
    phone,
    priced,
    source: data.source ?? 'admin_manual',
    status: 'received',
    extra: {
      internal_notes: data.internal_notes ?? null,
      estimated_days: data.estimated_days ?? null,
      ai_estimate_days: data.ai_estimate_days ?? null,
      estimate_source: data.estimated_days != null ? data.estimate_source : null,
    },
  });
}

/**
 * Kontrol konkurensi (AC-02.10): ubah hanya bila `updated_at` masih sama dengan yang dilihat
 * klien. Nol baris terubah berarti sudah diubah tab lain (CONFLICT) atau pesanan tidak ada.
 */
async function guardedUpdate(tx, id, seenUpdatedAt, data) {
  const { count } = await tx.order.updateMany({
    where: { id, updated_at: new Date(seenUpdatedAt) },
    data: { ...data, updated_at: new Date() },
  });
  if (count === 0) {
    const exists = await tx.order.findUnique({ where: { id }, select: { id: true } });
    throw exists ? conflict() : notFound();
  }
}

/**
 * Klien yang melihat data usang mendapat CONFLICT lebih dulu, bukan galat aturan dari keadaan
 * yang belum ia lihat. `guardedUpdate` tetap menjaga balapan antara cek ini dan penulisan.
 */
function assertFresh(order, seenUpdatedAt) {
  if (order.updated_at.getTime() !== new Date(seenUpdatedAt).getTime()) throw conflict();
}

/** Field yang boleh diubah per status (AC-02.7). */
const EDITABLE = {
  pending_confirmation: 'all',
  received: 'all',
  processing: ['internal_notes'],
  done: ['internal_notes'],
  completed: [],
  cancelled: [],
};

/** ADM-07: edit pesanan. Total selalu dihitung ulang server. */
export async function patchOrder(id, { updated_at, ...changes }) {
  const order = await getAdminOrder(id);
  assertFresh(order, updated_at);
  const allowed = EDITABLE[order.status];
  if (allowed !== 'all') {
    const blocked = Object.keys(changes).filter((f) => !allowed.includes(f));
    if (blocked.length) {
      throw validationError(
        ...blocked.map((field) => ({
          field,
          message: 'Field ini tidak dapat diubah pada status sekarang.',
        })),
      );
    }
  }

  const merged = {
    fulfillment: changes.fulfillment ?? order.fulfillment,
    area: 'area' in changes ? changes.area : order.area,
    address_text: 'address_text' in changes ? changes.address_text : order.address_text,
    scheduled_date: changes.scheduled_date ?? fromDbDate(order.scheduled_date),
    scheduled_slot: changes.scheduled_slot ?? order.scheduled_slot,
  };
  const pickup = merged.fulfillment === 'pickup';
  const errors = [];
  refineFulfillment(merged, {
    addIssue: (i) => errors.push({ field: i.path[0], message: i.message }),
  });
  // AC-01.4 hanya untuk jadwal yang benar-benar diubah, agar mengedit catatan pesanan lama tidak
  // ditolak karena tanggalnya sudah lewat.
  const scheduleChanged =
    merged.scheduled_date !== fromDbDate(order.scheduled_date) ||
    merged.scheduled_slot !== order.scheduled_slot;
  if (scheduleChanged) {
    const err = checkSchedule(merged.scheduled_date, merged.scheduled_slot, MAX_ADVANCE_DAYS);
    if (err) errors.push(err);
  }
  if ('estimated_days' in changes && changes.estimated_days != null && !changes.estimate_source) {
    errors.push({ field: 'estimate_source', message: 'Sumber estimasi wajib diisi.' });
  }
  if ('estimate_source' in changes && !('estimated_days' in changes)) {
    errors.push({ field: 'estimate_source', message: 'Kirim sumber bersama estimasi hari.' });
  }
  if (errors.length) throw validationError(...errors);

  const data = {};
  for (const f of ['customer_notes', 'internal_notes']) {
    if (f in changes) data[f] = changes[f] ?? null;
  }
  if ('estimated_days' in changes) {
    data.estimated_days = changes.estimated_days ?? null;
    // Sumber hanya bermakna bila ada nilai hari; menghapus estimasi ikut mengosongkan sumbernya.
    data.estimate_source = data.estimated_days == null ? null : changes.estimate_source;
  }
  if (
    ['fulfillment', 'area', 'address_text', 'scheduled_date', 'scheduled_slot'].some(
      (f) => f in changes,
    )
  ) {
    Object.assign(data, {
      fulfillment: merged.fulfillment,
      area: pickup ? merged.area : null,
      address_text: pickup ? merged.address_text : null,
      scheduled_date: toDbDate(merged.scheduled_date),
      scheduled_slot: merged.scheduled_slot,
    });
  }

  let newLines = null;
  if (changes.items) {
    // Item diganti seluruhnya: snapshot baru dari katalog sekarang (ADM-07).
    const priced = calculate({
      items: changes.items,
      orderType: order.order_type,
      fulfillment: merged.fulfillment,
      area: merged.area,
      catalog: await loadCatalog(changes.items.map((i) => i.catalog_code)),
    });
    newLines = priced.lines;
    Object.assign(data, {
      subtotal_idr: priced.subtotal,
      shipping_idr: priced.shipping,
      total_idr: priced.total,
    });
  } else if ('fulfillment' in data) {
    // Hanya ongkir yang berubah; snapshot harga item lama tetap (AC-03.6).
    const shipping = pickup ? (SHIPPING[merged.area] ?? 0) : SHIPPING.dropoff;
    Object.assign(data, { shipping_idr: shipping, total_idr: order.subtotal_idr + shipping });
  }

  return prisma.$transaction(async (tx) => {
    await guardedUpdate(tx, id, updated_at, data);
    if (newLines) {
      await tx.orderItem.deleteMany({ where: { order_id: id } });
      await tx.orderItem.createMany({ data: newLines.map((l) => ({ ...l, order_id: id })) });
    }
    return getAdminOrder(id, tx);
  }, TX_OPTIONS);
}

/** Terapkan rencana mesin status dalam satu transaksi bersama riwayat (DATABASE 6). */
async function applyPlan(id, updated_at, plan) {
  return prisma.$transaction(async (tx) => {
    await guardedUpdate(tx, id, updated_at, plan.data);
    await tx.orderStatusHistory.create({ data: { order_id: id, ...plan.history } });
    return getAdminOrder(id, tx);
  }, TX_OPTIONS);
}

/** ADM-08. */
export async function confirmOrder(id, body) {
  const order = await prisma.order.findUnique({
    where: { id },
    select: { status: true, order_type: true, updated_at: true },
  });
  if (!order) throw notFound();
  assertFresh(order, body.updated_at);
  return applyPlan(id, body.updated_at, planConfirm(order, body));
}

/** ADM-09. */
export async function changeStatus(id, body) {
  const order = await prisma.order.findUnique({
    where: { id },
    select: { status: true, updated_at: true },
  });
  if (!order) throw notFound();
  assertFresh(order, body.updated_at);
  return applyPlan(id, body.updated_at, planStatusChange(order.status, body));
}
