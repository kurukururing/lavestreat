import { randomInt } from 'node:crypto';
import { ORDER_CODE_ALPHABET, ORDER_CODE_LENGTH } from '@lavestreat/shared';

/**
 * ID pesanan `LS-XXXXXXXX` dari alfabet BR-07 memakai pembangkit acak kriptografis.
 * @param {(max: number) => number} [pick] dapat diganti di tes
 */
export function generateCode(pick = (max) => randomInt(max)) {
  let body = '';
  for (let i = 0; i < ORDER_CODE_LENGTH; i++)
    body += ORDER_CODE_ALPHABET[pick(ORDER_CODE_ALPHABET.length)];
  return `LS-${body}`;
}

/**
 * Normalisasi input lacak (BR-07): tidak peka huruf, spasi tepi dibuang, awalan `LS-` dan tanda
 * hubung opsional.
 * @returns {string | null} kode kanonik atau null bila format salah
 */
export function normalizeCode(raw) {
  // Alfabet tanpa huruf L, jadi awalan "LS" tidak pernah bagian dari isi kode.
  const body = String(raw ?? '')
    .trim()
    .toUpperCase()
    .replace(/-/g, '')
    .replace(/^LS/, '');
  const valid =
    body.length === ORDER_CODE_LENGTH && [...body].every((ch) => ORDER_CODE_ALPHABET.includes(ch));
  return valid ? `LS-${body}` : null;
}
