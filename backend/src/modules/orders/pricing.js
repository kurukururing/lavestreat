import { SHIPPING } from '../../config/constants.js';
import { validationError } from '../../lib/errors.js';

const MAX_LINES = 20;
const QTY_MIN = 1;
const QTY_MAX = 10;

/**
 * @typedef {{ code: string, type: 'service'|'addon'|'product', name: string, price_idr: number,
 *   active: boolean }} CatalogEntry
 * @typedef {{ item_type: string, catalog_code: string, name_snapshot: string,
 *   unit_price_snapshot: number, qty: number, line_total: number }} PricedLine
 */

/**
 * Hitung harga pesanan dari katalog server (ARCHITECTURE 4.4, BR-02, BR-03). Fungsi murni:
 * katalog dikirim sebagai argumen dan nilai uang dari klien tidak pernah dibaca (AC-01.5).
 * Melempar AppError 422 dengan galat per field bila aturan item dilanggar.
 * @param {{ items: {catalog_code: string, qty: number}[], orderType: 'treatment'|'product_only',
 *   fulfillment: 'pickup'|'dropoff', area?: 'sidoarjo'|'surabaya'|null,
 *   catalog: CatalogEntry[] }} input
 * @returns {{ lines: PricedLine[], subtotal: number, shipping: number, total: number }}
 */
export function calculate({ items, orderType, fulfillment, area, catalog }) {
  if (!Array.isArray(items) || items.length === 0) {
    throw validationError({ field: 'items', message: 'Pilih minimal satu layanan atau produk' });
  }
  if (items.length > MAX_LINES) {
    throw validationError({ field: 'items', message: `Maksimal ${MAX_LINES} baris item.` });
  }

  const byCode = new Map(catalog.filter((c) => c.active).map((c) => [c.code, c]));
  const errors = [];
  const seen = new Set();
  const lines = [];

  items.forEach((item, i) => {
    const entry = byCode.get(item.catalog_code);
    if (!entry) {
      errors.push({ field: `items[${i}].catalog_code`, message: 'Layanan tidak ada di katalog.' });
      return;
    }
    if (seen.has(entry.code)) {
      errors.push({ field: `items[${i}].catalog_code`, message: 'Item ini sudah dipilih.' });
      return;
    }
    seen.add(entry.code);
    if (!Number.isInteger(item.qty) || item.qty < QTY_MIN || item.qty > QTY_MAX) {
      errors.push({ field: `items[${i}].qty`, message: 'Jumlah harus 1 sampai 10.' });
      return;
    }
    lines.push({
      index: i,
      item_type: entry.type,
      catalog_code: entry.code,
      name_snapshot: entry.name,
      unit_price_snapshot: entry.price_idr,
      qty: item.qty,
      line_total: entry.price_idr * item.qty,
    });
  });
  if (errors.length) throw validationError(...errors);

  const services = lines.filter((l) => l.item_type === 'service');
  const addons = lines.filter((l) => l.item_type === 'addon');
  const pairs = services.reduce((sum, l) => sum + l.qty, 0);

  if (orderType === 'product_only') {
    if (lines.some((l) => l.item_type !== 'product')) {
      errors.push({ field: 'items', message: 'Pesanan produk saja hanya boleh berisi produk.' });
    }
  } else if (services.length === 0) {
    errors.push({
      field: 'items',
      message: addons.length
        ? 'Add-on hanya bisa dipilih bersama layanan cuci.'
        : 'Pilih minimal satu layanan cuci.',
    });
  }
  // GAP-09: qty add-on tidak melebihi jumlah pasang semua baris layanan.
  for (const addon of addons) {
    if (services.length && addon.qty > pairs) {
      errors.push({
        field: `items[${addon.index}].qty`,
        message: `Jumlah add-on maksimal ${pairs}, sesuai jumlah pasang layanan.`,
      });
    }
  }
  // BR-02 (asumsi A-3, Q-04): dua percepatan tidak boleh bersamaan.
  if (seen.has('EXPRESS') && seen.has('FASTTRACK')) {
    errors.push({
      field: 'items',
      message: 'Express Clean dan Fast Track tidak dapat dipilih bersamaan.',
    });
  }
  if (errors.length) throw validationError(...errors);

  const subtotal = lines.reduce((sum, l) => sum + l.line_total, 0);
  // BR-03: ongkir flat per pesanan, hanya untuk jemput.
  const shipping = fulfillment === 'pickup' ? (SHIPPING[area] ?? 0) : SHIPPING.dropoff;
  return {
    lines: lines.map(({ index: _index, ...line }) => line),
    subtotal,
    shipping,
    total: subtotal + shipping,
  };
}
