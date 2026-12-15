import { randomInt, randomUUID } from 'node:crypto';

import { expect } from '@playwright/test';
import sharp from 'sharp';

import { ADMIN } from './env.js';

/** IP palsu per tes agar batas pesanan per IP (SEC-04) tidak terpakai bersama. */
export const freshIp = () => `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;

export async function useFreshIp(page) {
  const ip = freshIp();
  await page.setExtraHTTPHeaders({ 'X-Forwarded-For': ip });
  return ip;
}

/**
 * Banyak aksi tampil dua kali (kartu samping di desktop, bilah lengket di ponsel), satu di
 * antaranya tersembunyi. Ambil yang terlihat di viewport ini.
 */
export const visible = (locator) => locator.filter({ visible: true }).first();

/** Besok dalam Asia/Jakarta (YYYY-MM-DD), tanggal jadwal yang selalu valid (BR-01). */
export function tomorrowJakarta() {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** JPEG kecil sungguhan: server memvalidasi magic bytes dan memprosesnya dengan sharp. */
export const jpegFile = async (name, background) => ({
  name,
  mimeType: 'image/jpeg',
  buffer: await sharp({ create: { width: 320, height: 240, channels: 3, background } })
    .jpeg()
    .toBuffer(),
});

/** Pesanan menunggu konfirmasi lewat API publik (bentuk PUB-02), mengembalikan `code`. */
export async function createPendingOrder(request) {
  const res = await request.post('/api/public/orders', {
    headers: { 'X-Forwarded-For': freshIp(), 'Idempotency-Key': randomUUID() },
    data: {
      order_type: 'treatment',
      items: [{ catalog_code: 'SUEDE', qty: 1 }],
      fulfillment: 'dropoff',
      area: null,
      scheduled_date: tomorrowJakarta(),
      scheduled_slot: 'noon',
      customer: { name: 'Sari Dummy', phone: '081300000000', email: null },
      address_text: null,
      lat: null,
      lng: null,
      customer_notes: null,
      website: '',
    },
  });
  expect(res.status(), await res.text()).toBe(201);
  return (await res.json()).code;
}

export async function login(page) {
  await expect(page.getByRole('heading', { name: 'Masuk ke panel pemilik' })).toBeVisible();
  await page.getByLabel('Username').fill(ADMIN.username);
  await page.getByLabel('Kata sandi').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Masuk' }).click();
}
