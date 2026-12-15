import { randomUUID } from 'node:crypto';
import { publicOrderSchema } from '@lavestreat/shared/schemas';
import { describe, expect, test } from 'vitest';
import { normalizePhone, phoneFragment } from '../src/lib/phone.js';
import { addDays, checkSchedule, daysBetween, jakartaDate, jakartaTime } from '../src/lib/time.js';
import { createTrackGuard } from '../src/middleware/rateLimit.js';
import { formatPath, parseOrThrow } from '../src/middleware/validate.js';

describe('phone (BR-06, AUDIT D-15)', () => {
  test.each([
    ['081200000000', '+6281200000000'],
    ['0812-0000-0000', '+6281200000000'],
    ['62 812 0000 0000', '+6281200000000'],
    ['+6281200000000', '+6281200000000'],
  ])('%s → %s', (raw, e164) => expect(normalizePhone(raw)).toBe(e164));

  test.each(['', '12345', '0212000000', '+1 555 0000 000', '08120000000000000', 'abc', null])(
    'menolak %s',
    (raw) => expect(normalizePhone(raw)).toBeNull(),
  );

  test('kueri nomor dinormalisasi, kueri nama tidak', () => {
    expect(phoneFragment('0812')).toBe('+62812');
    expect(phoneFragment('812')).toBe('812');
    expect(phoneFragment('+62 812-00')).toBe('+6281200');
    expect(phoneFragment('Budi')).toBeNull();
    expect(phoneFragment('LS-ABCD')).toBeNull();
    expect(phoneFragment('+-')).toBeNull();
  });
});

describe('time (Asia/Jakarta, AC-01.4)', () => {
  // 2026-12-01 17:30 UTC = 2026-12-02 00:30 WIB: tanggal berganti lebih awal dari UTC (EC-25).
  const lateUtc = new Date('2026-12-01T17:30:00Z');

  test('tanggal dan jam dihitung di WIB', () => {
    expect(jakartaDate(lateUtc)).toBe('2026-12-02');
    expect(jakartaTime(lateUtc)).toBe('00:30');
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(daysBetween('2026-12-01', '2026-12-04')).toBe(3);
  });

  const now = new Date('2026-12-02T06:30:00Z'); // 13:30 WIB
  test.each([
    ['2026-12-01', 'morning', 'scheduled_date'],
    ['2027-01-02', 'morning', 'scheduled_date'],
    ['2026-12-02', 'morning', 'scheduled_slot'],
  ])('menolak %s %s', (date, slot, field) =>
    expect(checkSchedule(date, slot, 30, now)?.field).toBe(field),
  );

  test.each([
    ['2026-12-02', 'noon'],
    ['2026-12-02', 'evening'],
    ['2027-01-01', 'morning'],
  ])('menerima %s %s', (date, slot) => expect(checkSchedule(date, slot, 30, now)).toBeNull());
});

describe('validasi Zod (API 1.2)', () => {
  test('path penuh', () => {
    expect(formatPath(['items', 0, 'qty'])).toBe('items[0].qty');
    expect(formatPath(['customer', 'phone'])).toBe('customer.phone');
  });

  const valid = {
    order_type: 'treatment',
    items: [{ catalog_code: 'EASY', qty: 1 }],
    fulfillment: 'pickup',
    area: 'sidoarjo',
    scheduled_date: '2026-12-10',
    scheduled_slot: 'morning',
    customer: { name: 'Budi Contoh', phone: '081200000000', email: '' },
    address_text: 'Jl. Contoh No. 1, Sidoarjo',
    customer_notes: '',
    website: '',
  };

  test('body valid lolos, string kosong menjadi null', () => {
    const data = parseOrThrow(publicOrderSchema, valid);
    expect(data.customer.email).toBeNull();
    expect(data.customer_notes).toBeNull();
  });

  test('galat per field berbahasa Indonesia dengan path penuh', () => {
    const err = (() => {
      try {
        parseOrThrow(publicOrderSchema, {
          ...valid,
          items: [{ catalog_code: 'EASY', qty: 11 }],
          address_text: 'pendek',
          customer: { ...valid.customer, name: 'B' },
        });
      } catch (e) {
        return e;
      }
    })();
    expect(err.status).toBe(422);
    expect(err.code).toBe('VALIDATION_ERROR');
    expect(err.details).toEqual(
      expect.arrayContaining([
        { field: 'items[0].qty', message: 'Jumlah maksimal 10.' },
        { field: 'customer.name', message: 'Nama 2 sampai 80 karakter.' },
        { field: 'address_text', message: 'Alamat 10 sampai 300 karakter.' },
      ]),
    );
  });

  test('item kosong memakai pesan AC-01.1', () => {
    expect(() => parseOrThrow(publicOrderSchema, { ...valid, items: [] })).toThrow(
      expect.objectContaining({
        details: [{ field: 'items', message: 'Pilih minimal satu layanan atau produk' }],
      }),
    );
  });
});

describe('pemblokir percobaan lacak (SEC-04)', () => {
  test('lebih dari 15 gagal dalam jendela memblokir IP itu saja', async () => {
    const guard = createTrackGuard({ prefix: `t-${randomUUID()}:` });
    const req = { ip: '203.0.113.9' };
    const other = { ip: '203.0.113.10' };
    const pass = async (r) => {
      let error;
      await guard.middleware(r, {}, (e) => (error = e));
      return !error;
    };
    for (let i = 0; i < 15; i++) await guard.miss(req);
    expect(await pass(req)).toBe(true);
    await guard.miss(req);
    expect(await pass(req)).toBe(false);
    expect(await pass(other)).toBe(true);
  });
});

describe('foto: batas piksel (bom dekompresi)', () => {
  test('PNG kecil berukuran > 40 MP ditolak UPLOAD_INVALID, bukan menghabiskan memori', async () => {
    const { default: sharp } = await import('sharp');
    const { processPhoto } = await import('../src/modules/photos/process.js');
    const bomb = await sharp({
      create: { width: 7000, height: 7000, channels: 3, background: '#ffffff' },
    })
      .png({ compressionLevel: 9 })
      .toBuffer();
    expect(bomb.length).toBeLessThan(5 * 1024 * 1024);
    await expect(processPhoto(bomb)).rejects.toMatchObject({
      code: 'UPLOAD_INVALID',
      message: 'Resolusi foto terlalu besar.',
    });
  });
});
