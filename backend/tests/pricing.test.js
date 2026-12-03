import { describe, expect, test } from 'vitest';
import { CATALOG } from '../prisma/catalog.js';
import { generateCode, normalizeCode } from '../src/modules/orders/code.js';
import { calculate } from '../src/modules/orders/pricing.js';

const catalog = CATALOG.map((c) => ({ ...c, active: true }));
const run = (items, extra = {}) =>
  calculate({
    items,
    orderType: 'treatment',
    fulfillment: 'dropoff',
    area: null,
    catalog,
    ...extra,
  });
const errorOf = (fn) => {
  try {
    fn();
  } catch (e) {
    return e;
  }
  throw new Error('tidak melempar');
};

describe('pricing.calculate (BR-02, BR-03)', () => {
  test('contoh BR-03: 1 × Easy Clean + jemput Sidoarjo = Rp20.000', () => {
    const r = run([{ catalog_code: 'EASY', qty: 1 }], { fulfillment: 'pickup', area: 'sidoarjo' });
    expect(r).toMatchObject({ subtotal: 15000, shipping: 5000, total: 20000 });
  });

  test('ongkir flat per pesanan, Surabaya 10.000, antar sendiri 0', () => {
    const items = [{ catalog_code: 'DEEP', qty: 3 }];
    expect(run(items, { fulfillment: 'pickup', area: 'surabaya' }).shipping).toBe(10000);
    expect(run(items).shipping).toBe(0);
  });

  test('baris berisi snapshot nama, harga, dan item_type', () => {
    const r = run([
      { catalog_code: 'EASY', qty: 2 },
      { catalog_code: 'UNYELLOWING', qty: 2 },
      { catalog_code: 'SHOE_CLEANER', qty: 1 },
    ]);
    expect(r.lines).toEqual([
      {
        item_type: 'service',
        catalog_code: 'EASY',
        name_snapshot: 'Easy Clean',
        unit_price_snapshot: 15000,
        qty: 2,
        line_total: 30000,
      },
      {
        item_type: 'addon',
        catalog_code: 'UNYELLOWING',
        name_snapshot: 'Unyellowing Treat',
        unit_price_snapshot: 25000,
        qty: 2,
        line_total: 50000,
      },
      {
        item_type: 'product',
        catalog_code: 'SHOE_CLEANER',
        name_snapshot: 'Shoe Cleaner',
        unit_price_snapshot: 15000,
        qty: 1,
        line_total: 15000,
      },
    ]);
    expect(r.total).toBe(95000);
  });

  test('harga diambil dari katalog, bukan dari klien (EC-11)', () => {
    const r = run([{ catalog_code: 'EASY', qty: 1, price_idr: 1, line_total: 1 }]);
    expect(r.total).toBe(15000);
  });

  test.each([
    ['item kosong (EC-26)', [], 'items'],
    [
      '21 baris (EC-26)',
      Array.from({ length: 21 }, () => ({ catalog_code: 'EASY', qty: 1 })),
      'items',
    ],
    ['kode tidak ada', [{ catalog_code: 'XYZ', qty: 1 }], 'items[0].catalog_code'],
    [
      'kode dobel',
      [
        { catalog_code: 'EASY', qty: 1 },
        { catalog_code: 'EASY', qty: 1 },
      ],
      'items[1].catalog_code',
    ],
    ['qty 0', [{ catalog_code: 'EASY', qty: 0 }], 'items[0].qty'],
    ['qty 11', [{ catalog_code: 'EASY', qty: 11 }], 'items[0].qty'],
    ['add-on tanpa layanan (EC-09)', [{ catalog_code: 'UNYELLOWING', qty: 1 }], 'items'],
    ['hanya produk pada treatment', [{ catalog_code: 'SHOE_CLEANER', qty: 1 }], 'items'],
    [
      'qty add-on > total pasang (GAP-09)',
      [
        { catalog_code: 'EASY', qty: 1 },
        { catalog_code: 'DEEP', qty: 1 },
        { catalog_code: 'FASTTRACK', qty: 3 },
      ],
      'items[2].qty',
    ],
    [
      'EXPRESS + FASTTRACK',
      [
        { catalog_code: 'EXPRESS', qty: 1 },
        { catalog_code: 'FASTTRACK', qty: 1 },
      ],
      'items',
    ],
  ])('menolak %s', (_name, items, field) => {
    const err = errorOf(() => run(items));
    expect(err.status).toBe(422);
    expect(err.details.map((d) => d.field)).toContain(field);
  });

  test('add-on boleh sama dengan total pasang semua baris layanan', () => {
    const r = run([
      { catalog_code: 'EASY', qty: 1 },
      { catalog_code: 'DEEP', qty: 2 },
      { catalog_code: 'UNYELLOWING', qty: 3 },
    ]);
    expect(r.subtotal).toBe(15000 + 50000 + 75000);
  });

  test('item nonaktif diperlakukan tidak ada', () => {
    const inactive = catalog.map((c) => (c.code === 'EASY' ? { ...c, active: false } : c));
    const err = errorOf(() => run([{ catalog_code: 'EASY', qty: 1 }], { catalog: inactive }));
    expect(err.details[0].field).toBe('items[0].catalog_code');
  });

  test('product_only hanya produk', () => {
    expect(
      run([{ catalog_code: 'SHOE_CLEANER', qty: 2 }], { orderType: 'product_only' }).total,
    ).toBe(30000);
    const err = errorOf(() =>
      run([{ catalog_code: 'EASY', qty: 1 }], { orderType: 'product_only' }),
    );
    expect(err.details[0].field).toBe('items');
  });
});

describe('ID pesanan (BR-07)', () => {
  test('format LS- + 8 karakter dari alfabet', () => {
    for (let i = 0; i < 200; i++) expect(generateCode()).toMatch(/^LS-[A-HJKMNP-Z2-9]{8}$/);
  });

  test.each([
    ['ls-7k3m9qw2', 'LS-7K3M9QW2'],
    ['  7K3M9QW2 ', 'LS-7K3M9QW2'],
    ['LS7K3M-9QW2', 'LS-7K3M9QW2'],
  ])('normalisasi %s', (raw, code) => expect(normalizeCode(raw)).toBe(code));

  test.each(['LS-7K3M9QW', 'LS-7K3M9QW0', 'LS-OOOOOOOO', '', 'LS-7K3M9QW22'])('menolak %s', (raw) =>
    expect(normalizeCode(raw)).toBeNull(),
  );
});
