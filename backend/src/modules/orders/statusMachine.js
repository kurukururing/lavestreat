import { TRANSITIONS } from '@lavestreat/shared';
import { fieldError, invalidTransition } from '../../lib/errors.js';

// Tabel transisi ada di shared (satu sumber untuk server dan tombol front-end).
export { TRANSITIONS };

/**
 * Rencanakan perubahan status untuk POST /status. Murni: hanya menghitung kolom yang berubah.
 * @param {string} from status sekarang
 * @param {{ to_status: string, note?: string|null, cancel_reason?: string|null }} input
 * @param {Date} now
 * @returns {{ data: object, history: { from_status: string, to_status: string, note: string|null } }}
 */
export function planStatusChange(from, { to_status: to, note, cancel_reason }, now = new Date()) {
  const rule = TRANSITIONS[from];
  const history = (n) => ({ from_status: from, to_status: to, note: n ?? null, changed_at: now });

  if (!rule.forward && !rule.backward && !rule.cancel) {
    throw invalidTransition('Pesanan ini sudah ditutup, status tidak dapat diubah lagi.');
  }
  if (to === 'cancelled') {
    if (!cancel_reason) throw fieldError('cancel_reason', 'Alasan batal 5 sampai 200 karakter.');
    return {
      data: { status: to, cancelled_at: now, cancel_reason },
      history: history(note || cancel_reason),
    };
  }
  if (from === 'pending_confirmation') {
    throw invalidTransition('Perubahan status ini tidak diizinkan. Konfirmasi pesanan lebih dulu.');
  }
  if (rule.forward === to) {
    const data = { status: to };
    if (to === 'done') data.done_at = now;
    if (to === 'completed') data.completed_at = now;
    return { data, history: history(note) };
  }
  if (rule.backward === to) {
    if (!note) throw fieldError('note', 'Catatan wajib diisi untuk koreksi status.');
    const data = { status: to };
    // EC-20: mundur dari Selesai mengosongkan done_at agar durasi dasbor tidak salah.
    if (from === 'done') data.done_at = null;
    return { data, history: history(note) };
  }
  throw invalidTransition('Perubahan status ini tidak diizinkan.');
}

/**
 * Rencanakan konfirmasi (ADM-08): hanya dari `pending_confirmation`.
 * @param {{ status: string, order_type: string }} order
 */
export function planConfirm(order, { estimated_days, estimate_source }, now = new Date()) {
  if (order.status !== 'pending_confirmation') {
    throw invalidTransition('Pesanan ini sudah dikonfirmasi atau tidak lagi menunggu konfirmasi.');
  }
  // AC-09.2: hanya pesanan produk saja yang boleh tanpa estimasi.
  if (estimated_days == null && order.order_type === 'treatment') {
    throw fieldError('estimated_days', 'Estimasi harus 1 sampai 14 hari.');
  }
  if (estimated_days != null && !estimate_source) {
    throw fieldError('estimate_source', 'Sumber estimasi wajib diisi.');
  }
  return {
    data: {
      status: 'received',
      received_at: now,
      estimated_days: estimated_days ?? null,
      estimate_source: estimated_days != null ? estimate_source : null,
    },
    history: {
      from_status: 'pending_confirmation',
      to_status: 'received',
      note: null,
      changed_at: now,
    },
  };
}
