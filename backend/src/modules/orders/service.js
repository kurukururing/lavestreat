import { createHmac } from 'node:crypto';
import { MAX_ADVANCE_DAYS } from '../../config/constants.js';
import { env } from '../../config/env.js';
import { AppError, fieldError, notFound, validationError } from '../../lib/errors.js';
import { normalizePhone } from '../../lib/phone.js';
import { prisma } from '../../lib/prisma.js';
import { checkSchedule, toDbDate } from '../../lib/time.js';
import { loadCatalog } from '../catalog/service.js';
import { generateCode, normalizeCode } from './code.js';
import { calculate } from './pricing.js';

export const TRACK_NOT_FOUND = 'ID pesanan tidak ditemukan. Periksa kembali.';
const MAX_CODE_ATTEMPTS = 5;
const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 };

/** Relasi objek pesanan admin. Foto tanpa bytea (DATABASE 7.1). */
export const ADMIN_INCLUDE = {
  customer: true,
  items: { orderBy: { created_at: 'asc' } },
  photos: {
    select: {
      id: true,
      kind: true,
      mime: true,
      size_bytes: true,
      uploaded_by: true,
      created_at: true,
    },
    orderBy: { created_at: 'asc' },
  },
  status_history: { orderBy: { changed_at: 'asc' } },
  aftercare_messages: { orderBy: { created_at: 'asc' } },
};

const PUBLIC_INCLUDE = {
  items: { orderBy: { created_at: 'asc' } },
  photos: { select: { id: true, kind: true }, orderBy: { created_at: 'asc' } },
};

/** SEC-04: IP hanya disimpan sebagai HMAC. */
export const hashIp = (ip) =>
  createHmac('sha256', env.IP_HASH_SALT).update(String(ip)).digest('hex');

/**
 * Validasi aturan server yang tidak bisa dicek skema: jadwal Asia/Jakarta (AC-01.4), nomor
 * (BR-06), lalu hitung harga dari katalog database (AC-01.5).
 * @returns {Promise<{ phone: string, priced: ReturnType<typeof calculate> }>}
 */
export async function prepareOrder(data) {
  const errors = [];
  const schedule = checkSchedule(data.scheduled_date, data.scheduled_slot, MAX_ADVANCE_DAYS);
  if (schedule) errors.push(schedule);
  const phone = normalizePhone(data.customer.phone);
  if (!phone) errors.push({ field: 'customer.phone', message: 'Nomor WhatsApp tidak valid.' });
  if (errors.length) throw validationError(...errors);

  const catalog = await loadCatalog(data.items.map((i) => i.catalog_code));
  const priced = calculate({
    items: data.items,
    orderType: data.order_type,
    fulfillment: data.fulfillment,
    area: data.area,
    catalog,
  });
  return { phone, priced };
}

/** Field pesanan yang sama untuk publik dan manual. Area dan alamat dikosongkan bila antar sendiri. */
const orderColumns = (data) => {
  const pickup = data.fulfillment === 'pickup';
  return {
    order_type: data.order_type,
    fulfillment: data.fulfillment,
    area: pickup ? data.area : null,
    scheduled_date: toDbDate(data.scheduled_date),
    scheduled_slot: data.scheduled_slot,
    address_text: pickup ? data.address_text : null,
    lat: data.lat ?? null,
    lng: data.lng ?? null,
    customer_notes: data.customer_notes ?? null,
  };
};

const isUniqueViolation = (err) => err?.code === 'P2002';

/**
 * Simpan pesanan baru dalam satu transaksi (ARCHITECTURE 4.3 langkah 5): upsert pelanggan lewat
 * nomor, pesanan, item snapshot, riwayat pertama, dan foto pembeli. ID diulang bila tabrakan.
 * @param {{ data: object, phone: string, priced: object, source: string, status: string,
 *   extra?: object, photos?: object[], photoMeta?: object }} input
 */
export async function insertOrder({
  data,
  phone,
  priced,
  source,
  status,
  extra = {},
  photos = [],
  photoMeta,
}) {
  const now = new Date();
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        // BR-06: nama pelanggan mengikuti pesanan terbaru; snapshot di pesanan tidak berubah.
        const customer = await tx.customer.upsert({
          where: { phone_e164: phone },
          create: {
            name: data.customer.name,
            phone_e164: phone,
            email: data.customer.email ?? null,
          },
          update: {
            name: data.customer.name,
            ...(data.customer.email ? { email: data.customer.email } : {}),
          },
        });
        return tx.order.create({
          data: {
            code: generateCode(),
            customer_id: customer.id,
            source,
            status,
            customer_name_snapshot: data.customer.name,
            ...orderColumns(data),
            subtotal_idr: priced.subtotal,
            shipping_idr: priced.shipping,
            total_idr: priced.total,
            ...(status === 'received' ? { received_at: now } : {}),
            ...extra,
            items: { create: priced.lines },
            status_history: { create: { from_status: null, to_status: status, changed_at: now } },
            photos: {
              create: photos.map((p) => ({
                ...photoMeta,
                storage_key: p.storage_key,
                mime: p.mime,
                size_bytes: p.size_bytes,
                blob: { create: { data: p.data } },
              })),
            },
          },
          include: ADMIN_INCLUDE,
        });
      }, TX_OPTIONS);
    } catch (err) {
      if (!isUniqueViolation(err)) throw err;
      // Kunci idempotensi yang sama dikirim bersamaan: biarkan pemanggil mengembalikan pesanan itu.
      if (extra.idempotency_key) {
        const existing = await findByIdempotencyKey(extra.idempotency_key);
        if (existing) return { ...existing, replayed: true };
      }
      // Selain itu tabrakan `code`: ulangi dengan ID baru (BR-07).
    }
  }
  throw new AppError(500, 'INTERNAL', 'Terjadi kesalahan pada server.');
}

export const findByIdempotencyKey = (key) =>
  prisma.order.findUnique({
    where: { idempotency_key: key },
    select: { code: true, subtotal_idr: true, shipping_idr: true, total_idr: true },
  });

/**
 * Validasi header `Idempotency-Key` (AC-01.6). Opsional di server, panjang dibatasi.
 * @returns {string | null}
 */
export function readIdempotencyKey(req) {
  const key = req.get('Idempotency-Key');
  if (key === undefined || key === '') return null;
  if (key.length > 100) throw fieldError('Idempotency-Key', 'Kunci terlalu panjang.');
  return key;
}

/** PUB-03 s.d. PUB-05: pesanan berdasarkan kode lacak. null bila format salah atau tidak ada. */
export async function findPublicOrder(rawCode) {
  const code = normalizeCode(rawCode);
  if (!code) return null;
  return prisma.order.findUnique({ where: { code }, include: PUBLIC_INCLUDE });
}

/** Objek pesanan admin lengkap atau 404. */
export async function getAdminOrder(id, client = prisma) {
  const order = await client.order.findUnique({ where: { id }, include: ADMIN_INCLUDE });
  if (!order) throw notFound();
  return order;
}
