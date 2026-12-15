import { randomUUID } from 'node:crypto';
import path from 'node:path';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { prisma } from '../../src/lib/prisma.js';
import { addDays, jakartaDate } from '../../src/lib/time.js';

/**
 * App uji: satu proxy dipercaya agar tiap tes bisa memakai IP sendiri lewat X-Forwarded-For.
 * Prefix rate limit acak agar hitungan di tabel `rate_limits` tidak terbawa antar berkas dan run.
 */
export const makeApp = () =>
  createApp({
    distDir: path.resolve(import.meta.dirname, '../fixtures/spa'),
    trustProxyHops: 1,
    rateLimitPrefix: `t-${randomUUID()}`,
  });

let ipCounter = 0;
/** IP unik per panggilan agar rate limit per IP tidak memengaruhi tes lain. */
export const freshIp = () => `198.51.${Math.floor(++ipCounter / 250)}.${ipCounter % 250}`;

/** Kosongkan tabel transaksi seperti `data:purge` (katalog dan admin tetap). */
export async function resetData() {
  await prisma.$transaction([
    prisma.photoBlob.deleteMany(),
    prisma.orderPhoto.deleteMany(),
    prisma.orderItem.deleteMany(),
    prisma.orderStatusHistory.deleteMany(),
    prisma.aftercareMessage.deleteMany(),
    prisma.order.deleteMany(),
    prisma.customer.deleteMany(),
  ]);
}

/** Body PUB-02 valid dengan jadwal besok (selalu lolos AC-01.4). */
export const orderBody = (overrides = {}) => ({
  order_type: 'treatment',
  items: [
    { catalog_code: 'EASY', qty: 1 },
    { catalog_code: 'UNYELLOWING', qty: 1 },
  ],
  fulfillment: 'pickup',
  area: 'sidoarjo',
  scheduled_date: addDays(jakartaDate(), 1),
  scheduled_slot: 'morning',
  customer: { name: 'Budi Contoh', phone: '081200000000', email: null },
  address_text: 'Jl. Contoh No. 1, Sidoarjo',
  lat: null,
  lng: null,
  customer_notes: 'Noda minyak di midsole',
  website: '',
  ...overrides,
});

/** Buat pesanan publik lewat API dan kembalikan respons. */
export const postOrder = (app, body = orderBody(), headers = {}) =>
  request(app).post('/api/public/orders').set('X-Forwarded-For', freshIp()).set(headers).send(body);

export { prisma, request };

export const ADMIN = { username: 'pemilik-uji', password: 'kata-sandi-uji-123' };
export const ORIGIN = 'http://localhost:5173';

/** Buat akun admin uji (idempotent) lalu login; kembalikan header Cookie sesi. */
export async function adminCookie(app) {
  const { hashPassword } = await import('../../src/modules/auth/password.js');
  await prisma.adminUser.upsert({
    where: { username: ADMIN.username },
    create: { username: ADMIN.username, password_hash: await hashPassword(ADMIN.password) },
    update: {},
  });
  const res = await request(app)
    .post('/api/admin/auth/login')
    .set('X-Forwarded-For', freshIp())
    .send(ADMIN);
  return res.headers['set-cookie'][0].split(';')[0];
}

/** Klien admin: cookie sesi dan Origin yang sah (originCheck). */
export const admin = (app, cookie) => {
  const wrap = (method) => (url) =>
    request(app)[method](url).set('Cookie', cookie).set('Origin', ORIGIN);
  return { get: wrap('get'), post: wrap('post'), patch: wrap('patch'), delete: wrap('delete') };
};
