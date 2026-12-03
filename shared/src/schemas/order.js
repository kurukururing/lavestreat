import { z } from 'zod';

// Skema bentuk form pesanan (API.md PUB-02, ADM-05, ADM-07). Hanya bentuk dan panjang: harga,
// katalog, nomor WhatsApp (BR-06), dan tanggal terhadap Asia/Jakarta diperiksa di server.

/** Teks kosong atau spasi saja dianggap tidak diisi (`null`) sebelum divalidasi. */
export const emptyToNull = (schema) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? null : v), schema);

const nullableText = (max, message) => emptyToNull(z.string().trim().max(max, message).nullish());

export const orderItemSchema = z.object({
  catalog_code: z.string({ error: 'Layanan tidak ada di katalog.' }).trim().min(1).max(40),
  qty: z
    .number({ error: 'Jumlah harus berupa angka.' })
    .int('Jumlah harus bilangan bulat.')
    .min(1, 'Jumlah minimal 1.')
    .max(10, 'Jumlah maksimal 10.'),
});

export const orderItemsSchema = z
  .array(orderItemSchema, { error: 'Pilih minimal satu layanan atau produk' })
  .min(1, 'Pilih minimal satu layanan atau produk')
  .max(20, 'Maksimal 20 baris item.');

export const customerSchema = z.object({
  name: z
    .string({ error: 'Nama wajib diisi.' })
    .trim()
    .min(2, 'Nama 2 sampai 80 karakter.')
    .max(80, 'Nama 2 sampai 80 karakter.'),
  phone: z.string({ error: 'Nomor WhatsApp wajib diisi.' }).max(30, 'Nomor WhatsApp tidak valid.'),
  email: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
    z.email('Format email tidak valid.').max(120).nullish(),
  ),
});

/** Field jadwal dan pengantaran, dipakai juga oleh PATCH admin. */
export const fulfillmentFields = {
  fulfillment: z.enum(['pickup', 'dropoff'], { error: 'Pilih jemput atau antar sendiri.' }),
  area: z.enum(['sidoarjo', 'surabaya'], { error: 'Pilih area Sidoarjo atau Surabaya.' }).nullish(),
  scheduled_date: z.iso.date({ error: 'Pilih tanggal.' }),
  scheduled_slot: z.enum(['morning', 'noon', 'evening'], { error: 'Pilih slot waktu.' }),
  address_text: nullableText(300, 'Alamat 10 sampai 300 karakter.'),
};

export const orderFields = {
  order_type: z.enum(['treatment', 'product_only'], { error: 'Jenis pesanan tidak valid.' }),
  items: orderItemsSchema,
  ...fulfillmentFields,
  customer: customerSchema,
  lat: z.number().min(-90).max(90).nullish(),
  lng: z.number().min(-180).max(180).nullish(),
  customer_notes: nullableText(500, 'Catatan maksimal 500 karakter.'),
};

/**
 * Aturan antar-field pengantaran (AC-01.2, AC-01.3): jemput wajib area dan alamat 10–300
 * karakter. Dipakai lewat `superRefine` agar bisa dipakai ulang pada skema lain.
 */
export function refineFulfillment(value, ctx) {
  if (value.fulfillment !== 'pickup') return;
  if (!value.area) {
    ctx.addIssue({ code: 'custom', path: ['area'], message: 'Pilih area Sidoarjo atau Surabaya.' });
  }
  if (!value.address_text || value.address_text.length < 10) {
    ctx.addIssue({
      code: 'custom',
      path: ['address_text'],
      message: 'Alamat 10 sampai 300 karakter.',
    });
  }
}

/** Body PUB-02. `website` adalah honeypot (harus kosong). */
export const publicOrderSchema = z
  .object({ ...orderFields, website: z.string().max(200).optional() })
  .superRefine(refineFulfillment);
