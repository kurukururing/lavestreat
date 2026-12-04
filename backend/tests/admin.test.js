import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { addDays, jakartaDate } from '../src/lib/time.js';
import { planStatusChange } from '../src/modules/orders/statusMachine.js';
import {
  ADMIN,
  ORIGIN,
  admin,
  adminCookie,
  freshIp,
  makeApp,
  orderBody,
  postOrder,
  prisma,
  request,
  resetData,
} from './helpers/app.js';

const app = makeApp();
let api;
beforeAll(async () => {
  api = admin(app, await adminCookie(app));
});
beforeEach(resetData);

/** Pesanan publik baru, dikembalikan dalam bentuk objek admin. */
async function publicOrder(body = orderBody()) {
  const { body: created } = await postOrder(app, body);
  const { id } = await prisma.order.findUnique({ where: { code: created.code } });
  return (await api.get(`/api/admin/orders/${id}`)).body;
}

async function confirmed() {
  const o = await publicOrder();
  return (
    await api
      .post(`/api/admin/orders/${o.id}/confirm`)
      .send({ estimated_days: 3, estimate_source: 'manual', updated_at: o.updated_at })
  ).body;
}

const move = (o, to_status, extra = {}) =>
  api
    .post(`/api/admin/orders/${o.id}/status`)
    .send({ to_status, updated_at: o.updated_at, ...extra });

describe('autentikasi (ADM-01 s.d. ADM-03, SEC-05)', () => {
  test('login memberi cookie httpOnly, Secure, SameSite=Lax, tanpa Domain', async () => {
    const res = await request(app)
      .post('/api/admin/auth/login')
      .set('X-Forwarded-For', freshIp())
      .send(ADMIN);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ username: ADMIN.username });
    const cookie = res.headers['set-cookie'][0];
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/Secure/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(cookie).toMatch(/Max-Age=43200/);
    expect(cookie).not.toMatch(/Domain=/i);
  });

  test('username dan kata sandi salah memberi pesan identik', async () => {
    const wrongPass = await request(app)
      .post('/api/admin/auth/login')
      .set('X-Forwarded-For', freshIp())
      .send({ username: ADMIN.username, password: 'salah-salah' });
    const wrongUser = await request(app)
      .post('/api/admin/auth/login')
      .set('X-Forwarded-For', freshIp())
      .send({ username: 'tidak-ada', password: 'salah-salah' });
    expect(wrongPass.status).toBe(401);
    expect(wrongPass.body).toEqual(wrongUser.body);
  });

  test('field kosong 422, 5 gagal per username memberi 429', async () => {
    const empty = await request(app).post('/api/admin/auth/login').send({ username: '' });
    expect(empty.status).toBe(422);
    const username = `coba-${Date.now()}`;
    const attempt = () =>
      request(app)
        .post('/api/admin/auth/login')
        .set('X-Forwarded-For', freshIp())
        .send({ username, password: 'salah' });
    for (let i = 0; i < 5; i++) expect((await attempt()).status).toBe(401);
    expect((await attempt()).status).toBe(429);
  });

  test('tanpa sesi atau cookie palsu: 401 (AC-02.1)', async () => {
    expect((await request(app).get('/api/admin/orders')).status).toBe(401);
    const forged = await request(app).get('/api/admin/auth/me').set('Cookie', 'ls_session=palsu');
    expect(forged.status).toBe(401);
    expect(forged.body.error.code).toBe('UNAUTHORIZED');
  });

  test('me dan logout', async () => {
    expect((await api.get('/api/admin/auth/me')).body).toEqual({ username: ADMIN.username });
    const out = await api.post('/api/admin/auth/logout');
    expect(out.status).toBe(204);
    expect(out.headers['set-cookie'][0]).toMatch(/ls_session=;/);
  });

  test('originCheck: Origin asing atau kosong ditolak 403, Referer sah diterima', async () => {
    const cookie = await adminCookie(app);
    const evil = await request(app)
      .post('/api/admin/orders')
      .set('Cookie', cookie)
      .set('Origin', 'https://jahat.example')
      .send({});
    expect(evil.status).toBe(403);
    expect(evil.body.error.code).toBe('FORBIDDEN');
    const none = await request(app).post('/api/admin/orders').set('Cookie', cookie).send({});
    expect(none.status).toBe(403);
    const referer = await request(app)
      .post('/api/admin/orders')
      .set('Cookie', cookie)
      .set('Referer', `${ORIGIN}/admin/pesanan/baru`)
      .send({});
    expect(referer.status).toBe(422);
    // GET tidak diperiksa Origin.
    expect((await request(app).get('/api/admin/auth/me').set('Cookie', cookie)).status).toBe(200);
  });
});

describe('ADM-04 daftar pesanan', () => {
  test('amplop, urut terbaru, filter status, pencarian nomor/nama/ID (D-15)', async () => {
    await postOrder(app, orderBody({ customer: { name: 'Sari Dummy', phone: '081311110000' } }));
    const b = await postOrder(app);
    const res = await api.get('/api/admin/orders');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 1, page_size: 20, total: 2 });
    expect(res.body.data[0]).toMatchObject({
      code: b.body.code,
      status_label: 'Menunggu konfirmasi',
      customer_name: 'Budi Contoh',
      phone: '+6281200000000',
      total_idr: 45000,
    });
    for (const q of ['0812', '812', '+62812', '0812-0000']) {
      const r = await api.get('/api/admin/orders').query({ q });
      expect(r.body.data.map((o) => o.code)).toEqual([b.body.code]);
    }
    expect((await api.get('/api/admin/orders').query({ q: 'sari' })).body.total).toBe(1);
    const code = b.body.code.slice(3).toLowerCase();
    expect((await api.get('/api/admin/orders').query({ q: code })).body.total).toBe(1);
    const none = await api.get('/api/admin/orders').query({ q: 'tidak-ada-hasil' });
    expect(none.status).toBe(200);
    expect(none.body).toMatchObject({ data: [], total: 0 });
    const badge = await api
      .get('/api/admin/orders')
      .query({ status: 'pending_confirmation', page_size: 1 });
    expect(badge.body).toMatchObject({ total: 2, page_size: 1 });
    expect(badge.body.data).toHaveLength(1);
  });

  test('query salah 422', async () => {
    expect((await api.get('/api/admin/orders').query({ status: 'x' })).status).toBe(422);
    expect((await api.get('/api/admin/orders').query({ page_size: 99 })).status).toBe(422);
  });
});

describe('ADM-05 pesanan manual', () => {
  test('langsung received dengan received_at dan riwayat null → received', async () => {
    const res = await api.post('/api/admin/orders').send({
      ...orderBody({ website: undefined }),
      source: 'admin_ai_chat',
      internal_notes: 'Pelanggan langganan',
      estimated_days: 2,
      ai_estimate_days: 3,
      estimate_source: 'manual',
    });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      source: 'admin_ai_chat',
      status: 'received',
      status_label: 'Diterima',
      total_idr: 45000,
      estimated_days: 2,
      ai_estimate_days: 3,
      estimate_source: 'manual',
      status_history: [{ from_status: null, to_status: 'received' }],
    });
    expect(res.body.received_at).not.toBeNull();
    expect(res.body.estimated_done_date).toBe(
      addDays(jakartaDate(new Date(res.body.received_at)), 2),
    );
  });

  test('estimasi tanpa sumber dan tanggal lampau ditolak 422', async () => {
    const noSource = await api
      .post('/api/admin/orders')
      .send({ ...orderBody(), estimated_days: 2 });
    expect(noSource.body.error.details[0].field).toBe('estimate_source');
    const past = await api
      .post('/api/admin/orders')
      .send(orderBody({ scheduled_date: addDays(jakartaDate(), -2) }));
    expect(past.body.error.details[0].field).toBe('scheduled_date');
  });
});

describe('ADM-06 detail', () => {
  test('objek admin lengkap; uuid salah atau tidak ada 404', async () => {
    const o = await publicOrder();
    expect(o).toMatchObject({
      customer: { phone: '+6281200000000', email: null },
      address_text: 'Jl. Contoh No. 1, Sidoarjo',
      items: [
        {
          item_type: 'service',
          catalog_code: 'EASY',
          name: 'Easy Clean',
          unit_price_idr: 15000,
          qty: 1,
          line_total_idr: 15000,
        },
        {
          item_type: 'addon',
          catalog_code: 'UNYELLOWING',
          unit_price_idr: 25000,
          line_total_idr: 25000,
        },
      ],
      photos: [],
      aftercare_messages: [],
    });
    expect((await api.get('/api/admin/orders/bukan-uuid')).status).toBe(404);
    expect((await api.get('/api/admin/orders/00000000-0000-4000-8000-000000000000')).status).toBe(
      404,
    );
  });
});

describe('ADM-08 konfirmasi dan ADM-09 status (AC-02.4 s.d. AC-02.6)', () => {
  test('konfirmasi: received, received_at, estimasi, riwayat', async () => {
    const o = await confirmed();
    expect(o).toMatchObject({ status: 'received', estimated_days: 3, estimate_source: 'manual' });
    expect(o.status_history.map((h) => h.to_status)).toEqual(['pending_confirmation', 'received']);
    const again = await api
      .post(`/api/admin/orders/${o.id}/confirm`)
      .send({ estimated_days: 3, estimate_source: 'manual', updated_at: o.updated_at });
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('INVALID_TRANSITION');
  });

  test('konfirmasi tanpa estimasi atau di luar 1–14 ditolak', async () => {
    const o = await publicOrder();
    const res = await api
      .post(`/api/admin/orders/${o.id}/confirm`)
      .send({ estimated_days: 15, estimate_source: 'manual', updated_at: o.updated_at });
    expect(res.status).toBe(422);
    expect(res.body.error.details[0].field).toBe('estimated_days');
  });

  test('pending → received lewat /status ditolak (GAP-06)', async () => {
    const o = await publicOrder();
    const res = await move(o, 'received');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INVALID_TRANSITION');
  });

  test('alur maju sampai completed mengisi stempel waktu', async () => {
    let o = await confirmed();
    for (const to of ['processing', 'done', 'completed']) {
      const res = await move(o, to);
      expect(res.status).toBe(200);
      o = res.body;
    }
    expect(o.status_label).toBe('Diambil/Diantar');
    expect(o.done_at).not.toBeNull();
    expect(o.completed_at).not.toBeNull();
    expect((await move(o, 'cancelled', { cancel_reason: 'Coba batal' })).status).toBe(409);
  });

  test('lompat status ditolak, koreksi mundur wajib catatan dan mengosongkan done_at', async () => {
    let o = await confirmed();
    expect((await move(o, 'done')).status).toBe(409);
    o = (await move(o, 'processing')).body;
    o = (await move(o, 'done')).body;
    const noNote = await move(o, 'processing');
    expect(noNote.status).toBe(422);
    expect(noNote.body.error.details[0].field).toBe('note');
    const back = await move(o, 'processing', { note: 'Salah tekan' });
    expect(back.body).toMatchObject({ status: 'processing', done_at: null });
    expect(back.body.status_history.at(-1)).toMatchObject({
      from_status: 'done',
      to_status: 'processing',
      note: 'Salah tekan',
    });
    // received tidak bisa mundur ke pending_confirmation.
    const r = (await move(back.body, 'received', { note: 'mundur' })).body;
    expect((await move(r, 'pending_confirmation', { note: 'mundur' })).status).toBe(409);
  });

  test('batal wajib alasan 5–200 karakter, tersimpan di cancel_reason dan riwayat', async () => {
    const o = await publicOrder();
    expect((await move(o, 'cancelled')).status).toBe(422);
    expect((await move(o, 'cancelled', { cancel_reason: 'abc' })).status).toBe(422);
    const res = await move(o, 'cancelled', { cancel_reason: 'Pembeli membatalkan via WA' });
    expect(res.body).toMatchObject({
      status: 'cancelled',
      cancel_reason: 'Pembeli membatalkan via WA',
    });
    expect(res.body.cancelled_at).not.toBeNull();
    expect(res.body.status_history.at(-1).note).toBe('Pembeli membatalkan via WA');
  });

  test('updated_at usang memberi CONFLICT (AC-02.10, EC-23)', async () => {
    const o = await confirmed();
    expect((await move(o, 'processing')).status).toBe(200);
    const stale = await move(o, 'processing');
    expect(stale.status).toBe(409);
    expect(stale.body.error.code).toBe('CONFLICT');
  });

  test('tabel transisi murni', () => {
    expect(planStatusChange('received', { to_status: 'processing' }).data).toEqual({
      status: 'processing',
    });
    expect(() => planStatusChange('cancelled', { to_status: 'received' })).toThrow();
  });
});

describe('ADM-07 PATCH', () => {
  test('ganti item: total dihitung ulang server, snapshot baru', async () => {
    const o = await publicOrder();
    const res = await api.patch(`/api/admin/orders/${o.id}`).send({
      updated_at: o.updated_at,
      items: [{ catalog_code: 'DEEP', qty: 2 }],
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ subtotal_idr: 50000, shipping_idr: 5000, total_idr: 55000 });
    expect(res.body.items).toHaveLength(1);
    expect(res.body.updated_at).not.toBe(o.updated_at);
  });

  test('ganti metode: hanya ongkir berubah, snapshot harga lama tetap (AC-03.6)', async () => {
    const o = await publicOrder();
    await prisma.catalogItem.update({ where: { code: 'EASY' }, data: { price_idr: 99000 } });
    try {
      const res = await api.patch(`/api/admin/orders/${o.id}`).send({
        updated_at: o.updated_at,
        fulfillment: 'dropoff',
        area: null,
        address_text: null,
      });
      expect(res.body).toMatchObject({
        subtotal_idr: 40000,
        shipping_idr: 0,
        total_idr: 40000,
        area: null,
        address_text: null,
      });
    } finally {
      await prisma.catalogItem.update({ where: { code: 'EASY' }, data: { price_idr: 15000 } });
    }
  });

  test('field terlarang dan batas per status', async () => {
    const o = await confirmed();
    const forbidden = await api
      .patch(`/api/admin/orders/${o.id}`)
      .send({ updated_at: o.updated_at, total_idr: 1, status: 'done' });
    expect(forbidden.status).toBe(422);
    expect(forbidden.body.error.details.map((d) => d.field).sort()).toEqual([
      'status',
      'total_idr',
    ]);

    const processing = (await move(o, 'processing')).body;
    const items = await api
      .patch(`/api/admin/orders/${o.id}`)
      .send({ updated_at: processing.updated_at, customer_notes: 'x' });
    expect(items.status).toBe(422);
    const ok = await api
      .patch(`/api/admin/orders/${o.id}`)
      .send({ updated_at: processing.updated_at, internal_notes: 'Tali diganti' });
    expect(ok.body.internal_notes).toBe('Tali diganti');
  });

  test('PATCH menghapus estimasi ikut mengosongkan sumbernya', async () => {
    const o = await publicOrder();
    const set = await api
      .patch(`/api/admin/orders/${o.id}`)
      .send({ updated_at: o.updated_at, estimated_days: 3, estimate_source: 'ai' });
    expect(set.body).toMatchObject({ estimated_days: 3, estimate_source: 'ai' });
    const sourceOnly = await api
      .patch(`/api/admin/orders/${o.id}`)
      .send({ updated_at: set.body.updated_at, estimate_source: 'manual' });
    expect(sourceOnly.status).toBe(422);
    expect(sourceOnly.body.error.details[0].field).toBe('estimate_source');
    const cleared = await api
      .patch(`/api/admin/orders/${o.id}`)
      .send({ updated_at: set.body.updated_at, estimated_days: null });
    expect(cleared.body).toMatchObject({ estimated_days: null, estimate_source: null });
  });

  test('PATCH dengan updated_at usang: CONFLICT', async () => {
    const o = await publicOrder();
    await api
      .patch(`/api/admin/orders/${o.id}`)
      .send({ updated_at: o.updated_at, internal_notes: 'a' });
    const res = await api
      .patch(`/api/admin/orders/${o.id}`)
      .send({ updated_at: o.updated_at, internal_notes: 'b' });
    expect(res.body.error.code).toBe('CONFLICT');
  });
});

describe('ADM-19, ADM-20 pelanggan', () => {
  test('daftar dengan orders_count, pencarian nomor, detail berisi semua pesanan', async () => {
    await postOrder(app);
    await postOrder(app);
    await postOrder(app, orderBody({ customer: { name: 'Sari Dummy', phone: '081311110000' } }));
    const list = await api.get('/api/admin/customers').query({ q: '0813' });
    expect(list.body).toMatchObject({
      total: 1,
      data: [{ name: 'Sari Dummy', phone: '+6281311110000', orders_count: 1 }],
    });
    const all = await api.get('/api/admin/customers');
    const budi = all.body.data.find((c) => c.name === 'Budi Contoh');
    expect(budi.orders_count).toBe(2);
    const detail = await api.get(`/api/admin/customers/${budi.id}`);
    expect(detail.body.orders).toHaveLength(2);
    expect(detail.body.orders[0]).toMatchObject({
      status_label: 'Menunggu konfirmasi',
      total_idr: 45000,
    });
    expect((await api.get('/api/admin/customers/xyz')).status).toBe(404);
  });
});
