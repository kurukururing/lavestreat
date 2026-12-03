import { STATUS_LABELS } from '@lavestreat/shared';
import { addDays, fromDbDate, jakartaDate } from '../../lib/time.js';

// Setiap respons keluar lewat pemetaan eksplisit (ARCHITECTURE 4.1). Objek Prisma tidak pernah
// dikirim langsung: ini penjaga utama SEC-06.

const iso = (d) => (d ? d.toISOString() : null);
const num = (d) => (d === null || d === undefined ? null : Number(d));

/** BR-09: tanggal(received_at) + estimated_days, dihitung saat dibaca. */
export const estimatedDoneDate = (order) =>
  order.received_at && order.estimated_days
    ? addDays(jakartaDate(order.received_at), order.estimated_days)
    : null;

/** "Budi Contoh" menjadi "Budi C." (SEC-06). */
export function maskName(name) {
  const parts = name.trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts.at(-1)[0].toUpperCase()}.` : parts[0];
}

/** Respons 201 PUB-02 (juga dipakai replay idempotensi). */
export const toCreatedSummary = (order) => ({
  code: order.code,
  status: 'pending_confirmation',
  subtotal_idr: order.subtotal_idr,
  shipping_idr: order.shipping_idr,
  total_idr: order.total_idr,
});

const showResults = (status) => status === 'done' || status === 'completed';

/** PUB-03: DTO whitelist tanpa telepon, email, alamat, koordinat, catatan internal, uuid pesanan. */
export function toPublicOrder(order) {
  const pending = order.status === 'pending_confirmation';
  const results = showResults(order.status);
  return {
    code: order.code,
    status: order.status,
    status_label: STATUS_LABELS[order.status],
    order_type: order.order_type,
    estimated_days: pending ? null : order.estimated_days,
    estimated_done_date: pending ? null : estimatedDoneDate(order),
    customer_name_masked: maskName(order.customer_name_snapshot),
    fulfillment: order.fulfillment,
    area: order.area,
    scheduled_date: fromDbDate(order.scheduled_date),
    scheduled_slot: order.scheduled_slot,
    items: order.items.map((i) => ({ name: i.name_snapshot, qty: i.qty })),
    total_idr: order.total_idr,
    photos: results
      ? order.photos
          .filter((p) => p.kind !== 'before_customer')
          .map((p) => ({
            id: p.id,
            kind: p.kind,
            url: `/api/public/orders/${order.code}/photos/${p.id}`,
          }))
      : [],
    invoice_available: results,
  };
}

/** Ringkasan foto admin (ADM-12): tanpa storage_key dan tanpa isi gambar. */
export const toPhotoSummary = (p) => ({
  id: p.id,
  kind: p.kind,
  mime: p.mime,
  size_bytes: p.size_bytes,
  uploaded_by: p.uploaded_by,
  created_at: iso(p.created_at),
});

export const toAftercare = (m) => ({
  id: m.id,
  order_id: m.order_id,
  content: m.content,
  model_name: m.model_name,
  copied_at: iso(m.copied_at),
  created_at: iso(m.created_at),
});

/** Objek pesanan admin (API.md Bagian 5). */
export function toAdminOrder(order) {
  return {
    id: order.id,
    code: order.code,
    source: order.source,
    order_type: order.order_type,
    status: order.status,
    status_label: STATUS_LABELS[order.status],
    customer: {
      id: order.customer.id,
      name: order.customer.name,
      phone: order.customer.phone_e164,
      email: order.customer.email,
    },
    customer_name_snapshot: order.customer_name_snapshot,
    fulfillment: order.fulfillment,
    area: order.area,
    scheduled_date: fromDbDate(order.scheduled_date),
    scheduled_slot: order.scheduled_slot,
    address_text: order.address_text,
    lat: num(order.lat),
    lng: num(order.lng),
    customer_notes: order.customer_notes,
    internal_notes: order.internal_notes,
    items: order.items.map((i) => ({
      id: i.id,
      item_type: i.item_type,
      catalog_code: i.catalog_code,
      name: i.name_snapshot,
      unit_price_idr: i.unit_price_snapshot,
      qty: i.qty,
      line_total_idr: i.line_total,
    })),
    subtotal_idr: order.subtotal_idr,
    shipping_idr: order.shipping_idr,
    total_idr: order.total_idr,
    estimated_days: order.estimated_days,
    ai_estimate_days: order.ai_estimate_days,
    estimate_source: order.estimate_source,
    estimated_done_date: estimatedDoneDate(order),
    received_at: iso(order.received_at),
    done_at: iso(order.done_at),
    completed_at: iso(order.completed_at),
    cancelled_at: iso(order.cancelled_at),
    cancel_reason: order.cancel_reason,
    photos: order.photos.map(toPhotoSummary),
    status_history: order.status_history.map((h) => ({
      from_status: h.from_status,
      to_status: h.to_status,
      changed_at: iso(h.changed_at),
      note: h.note,
    })),
    aftercare_messages: order.aftercare_messages.map(toAftercare),
    created_at: iso(order.created_at),
    updated_at: iso(order.updated_at),
  };
}

/** Elemen daftar ADM-04. */
export const toAdminListItem = (order) => ({
  id: order.id,
  code: order.code,
  status: order.status,
  status_label: STATUS_LABELS[order.status],
  customer_name: order.customer_name_snapshot,
  phone: order.customer.phone_e164,
  order_type: order.order_type,
  fulfillment: order.fulfillment,
  scheduled_date: fromDbDate(order.scheduled_date),
  scheduled_slot: order.scheduled_slot,
  total_idr: order.total_idr,
  created_at: iso(order.created_at),
  updated_at: iso(order.updated_at),
});
