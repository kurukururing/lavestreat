/** Nilai enum `order_status` (DATABASE.md Bagian 2). */
export const ORDER_STATUSES = [
  'pending_confirmation',
  'received',
  'processing',
  'done',
  'completed',
  'cancelled',
];

/** Label tampilan BR-08. Ingat: `done` = "Selesai", `completed` = "Diambil/Diantar". */
export const STATUS_LABELS = {
  pending_confirmation: 'Menunggu konfirmasi',
  received: 'Diterima',
  processing: 'Diproses',
  done: 'Selesai',
  completed: 'Diambil/Diantar',
  cancelled: 'Dibatalkan',
};

/** Alfabet ID pesanan BR-07 (tanpa I, L, O, 0, 1). */
export const ORDER_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Panjang bagian acak ID `LS-XXXXXXXX` (Q-07). `orders.code` = char(11). */
export const ORDER_CODE_LENGTH = 8;

/** Slot jadwal BR-05 (DATABASE.md, nilai `scheduled_slot`). Jam dalam WIB. */
export const SLOTS = [
  { code: 'morning', label: 'PAGI', start: '09:00', end: '12:00' },
  { code: 'noon', label: 'SIANG', start: '13:00', end: '16:00' },
  { code: 'evening', label: 'SORE', start: '16:00', end: '19:00' },
];

/** Area layanan jemput (enum `service_area`) dan labelnya; dipakai form, detail, dan nota PDF. */
export const AREAS = [
  { value: 'sidoarjo', label: 'Sidoarjo' },
  { value: 'surabaya', label: 'Surabaya' },
];
export const AREA_LABELS = Object.fromEntries(AREAS.map((a) => [a.value, a.label]));

/** AC-01.4: jadwal paling jauh 30 hari ke depan. Dipakai form (klien) dan validasi server. */
export const MAX_ADVANCE_DAYS = 30;

/**
 * Transisi status (ARCHITECTURE 4.5, PRD 7.3). `forward` lewat /status, `backward` koreksi mundur
 * satu langkah (wajib catatan). `pending_confirmation` → `received` hanya lewat /confirm (GAP-06),
 * dan tidak ada jalan kembali ke sana. Server menegakkan, front-end hanya memilih tombol.
 */
export const TRANSITIONS = {
  pending_confirmation: { forward: null, backward: null, cancel: true },
  received: { forward: 'processing', backward: null, cancel: true },
  processing: { forward: 'done', backward: 'received', cancel: true },
  done: { forward: 'completed', backward: 'processing', cancel: true },
  completed: { forward: null, backward: null, cancel: false },
  cancelled: { forward: null, backward: null, cancel: false },
};
