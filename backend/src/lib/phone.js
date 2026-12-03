/**
 * BR-06: `08…`, `628…`, `+628…` (boleh spasi atau tanda hubung) menjadi `+628…`, 10–15 digit.
 * @param {unknown} raw
 * @returns {string | null} nomor E.164 atau null bila tidak valid
 */
export function normalizePhone(raw) {
  const compact = String(raw ?? '').replace(/[\s-]/g, '');
  const e164 = compact.replace(/^\+?62/, '+62').replace(/^0/, '+62');
  return /^\+628\d{7,12}$/.test(e164) ? e164 : null;
}

/**
 * AUDIT D-15: kueri pencarian yang berbentuk nomor (angka, `+`, spasi, tanda hubung) dinormalisasi
 * menjadi potongan `phone_e164` untuk `LIKE '%…%'`. "0812", "812", dan "+62812" sama-sama cocok.
 * @param {string} q
 * @returns {string | null} potongan nomor atau null bila kueri bukan nomor
 */
export function phoneFragment(q) {
  if (!/^[\d+\s-]+$/.test(q)) return null;
  const compact = q.replace(/[\s-]/g, '');
  if (!/\d/.test(compact)) return null;
  return compact.replace(/^0/, '+62');
}
