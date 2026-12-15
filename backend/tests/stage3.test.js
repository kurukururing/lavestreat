import sharp from 'sharp';
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { hasMultipleOrders } from '../src/modules/chat/service.js';
import { applyCaps } from '../src/modules/estimate/service.js';
import { fakeJpeg, jpegWithGps, pngImage } from './helpers/images.js';
import {
  admin,
  adminCookie,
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
afterEach(() => vi.unstubAllGlobals());

async function newOrder(body = orderBody()) {
  const { body: created } = await postOrder(app, body);
  return prisma.order.findUnique({ where: { code: created.code } });
}
const setStatus = (order, status, extra = {}) =>
  prisma.order.update({ where: { id: order.id }, data: { status, ...extra } });
const upload = async (order, kind, buffers) => {
  let req = api.post(`/api/admin/orders/${order.id}/photos`).field('kind', kind);
  for (const [i, b] of buffers.entries()) req = req.attach('files[]', b, `f${i}.jpg`);
  return req;
};

describe('foto admin (ADM-12 s.d. ADM-14, AC-03.1 s.d. AC-03.3)', () => {
  test('unggah: ringkasan tanpa storage_key, JPEG tanpa EXIF, bisa dibaca admin', async () => {
    const order = await newOrder();
    const res = await upload(order, 'before', [await jpegWithGps()]);
    expect(res.status).toBe(201);
    expect(Object.keys(res.body.photos[0]).sort()).toEqual([
      'created_at',
      'id',
      'kind',
      'mime',
      'size_bytes',
      'uploaded_by',
    ]);
    expect(res.body.photos[0]).toMatchObject({
      kind: 'before',
      mime: 'image/jpeg',
      uploaded_by: 'admin',
    });
    const img = await api
      .get(`/api/admin/orders/${order.id}/photos/${res.body.photos[0].id}`)
      .buffer();
    expect(img.headers['content-type']).toBe('image/jpeg');
    expect(img.headers['cache-control']).toMatch(/private/);
    const meta = await sharp(img.body).metadata();
    expect(meta.exif).toBeUndefined();
    expect(meta.width).toBe(1600);
  });

  test('batas 5 per jenis, berkas palsu, kind salah', async () => {
    const order = await newOrder();
    const png = await pngImage();
    expect((await upload(order, 'after', [png, png, png, png, png])).status).toBe(201);
    const over = await upload(order, 'after', [png]);
    expect(over.body.error).toMatchObject({
      code: 'UPLOAD_INVALID',
      details: [{ field: 'files' }],
    });
    const fake = await upload(order, 'before', [png, fakeJpeg()]);
    expect(fake.body.error.code).toBe('UPLOAD_INVALID');
    expect(await prisma.orderPhoto.count({ where: { kind: 'before' } })).toBe(0);
    const kind = await upload(order, 'before_customer', [png]);
    expect(kind.body.error.details[0].field).toBe('kind');
  });

  test('hapus, status akhir terkunci, foto pesanan lain 404', async () => {
    const order = await newOrder();
    const other = await newOrder();
    const { body } = await upload(order, 'before', [await pngImage()]);
    const photoId = body.photos[0].id;
    expect((await api.get(`/api/admin/orders/${other.id}/photos/${photoId}`)).status).toBe(404);
    expect((await api.delete(`/api/admin/orders/${other.id}/photos/${photoId}`)).status).toBe(404);

    await setStatus(order, 'completed');
    const locked = await api.delete(`/api/admin/orders/${order.id}/photos/${photoId}`);
    expect(locked.status).toBe(422);
    expect(locked.body.error.details[0]).toEqual({
      field: 'status',
      message: 'Pesanan sudah selesai diproses, foto tidak dapat diubah',
    });
    await setStatus(order, 'done');
    expect((await api.delete(`/api/admin/orders/${order.id}/photos/${photoId}`)).status).toBe(204);
    expect(await prisma.photoBlob.count()).toBe(0);
  });

  test('detail admin memuat foto pembeli tanpa bytea', async () => {
    const res = await request(app)
      .post('/api/public/orders')
      .set('X-Forwarded-For', '203.0.113.50')
      .field('data', JSON.stringify(orderBody()))
      .attach('files[]', await pngImage(), 'a.png');
    const order = await prisma.order.findUnique({ where: { code: res.body.code } });
    const detail = await api.get(`/api/admin/orders/${order.id}`);
    expect(detail.body.photos).toMatchObject([
      { kind: 'before_customer', uploaded_by: 'customer' },
    ]);
    expect(JSON.stringify(detail.body)).not.toMatch(/storage_key|"data"/);
    const img = await api.get(`/api/admin/orders/${order.id}/photos/${detail.body.photos[0].id}`);
    expect(img.status).toBe(200);
  });
});

describe('foto dan nota publik (PUB-04, PUB-05, AC-01.11, AC-03.8, EC-21)', () => {
  test('foto dan nota hanya tersedia saat done/completed, before_customer tidak pernah', async () => {
    const res = await request(app)
      .post('/api/public/orders')
      .set('X-Forwarded-For', '203.0.113.51')
      .field('data', JSON.stringify(orderBody()))
      .attach('files[]', await pngImage(), 'a.png');
    const order = await prisma.order.findUnique({ where: { code: res.body.code } });
    const customerPhoto = await prisma.orderPhoto.findFirst({ where: { order_id: order.id } });
    const { body } = await upload(order, 'after', [await pngImage()]);
    const afterId = body.photos[0].id;
    const photoUrl = (id) => `/api/public/orders/${order.code}/photos/${id}`;

    expect((await request(app).get(photoUrl(afterId))).status).toBe(404);
    const early = await request(app).get(`/api/public/orders/${order.code}/invoice`);
    expect(early.status).toBe(403);
    expect(early.body.error.code).toBe('INVOICE_NOT_AVAILABLE');

    await setStatus(order, 'done', { received_at: new Date(), estimated_days: 2 });
    const track = await request(app).get(`/api/public/orders/${order.code}`);
    expect(track.body.invoice_available).toBe(true);
    expect(track.body.photos).toEqual([{ id: afterId, kind: 'after', url: photoUrl(afterId) }]);
    const img = await request(app).get(track.body.photos[0].url);
    expect(img.status).toBe(200);
    expect(img.headers['content-type']).toBe('image/jpeg');
    const hidden = await request(app).get(photoUrl(customerPhoto.id));
    expect(hidden.status).toBe(404);
    expect(hidden.body.error.message).toBe('ID pesanan tidak ditemukan. Periksa kembali.');

    const pdf = await request(app)
      .get(`/api/public/orders/${order.code.toLowerCase()}/invoice`)
      .buffer();
    expect(pdf.status).toBe(200);
    expect(pdf.headers['content-type']).toBe('application/pdf');
    expect(pdf.headers['content-disposition']).toBe(
      `attachment; filename="nota-${order.code}.pdf"`,
    );
    expect(pdf.body.subarray(0, 5).toString()).toBe('%PDF-');

    await setStatus(order, 'cancelled');
    expect((await request(app).get(photoUrl(afterId))).status).toBe(404);
    expect((await request(app).get(`/api/public/orders/${order.code}/invoice`)).status).toBe(403);
  });
});

describe('nota admin (ADM-15)', () => {
  test('PDF inline dengan X-Invoice-Warning sampai foto lengkap', async () => {
    const order = await newOrder();
    const first = await api.get(`/api/admin/orders/${order.id}/invoice`).buffer();
    expect(first.status).toBe(200);
    expect(first.headers['content-disposition']).toBe(`inline; filename="nota-${order.code}.pdf"`);
    expect(first.headers['x-invoice-warning']).toBe('missing_before_photo,missing_after_photo');
    await upload(order, 'before', [await pngImage()]);
    await upload(order, 'after', [await jpegWithGps()]);
    const full = await api.get(`/api/admin/orders/${order.id}/invoice`).buffer();
    expect(full.headers['x-invoice-warning']).toBeUndefined();
    expect(full.body.length).toBeGreaterThan(first.body.length);
    expect(
      (await api.get('/api/admin/orders/00000000-0000-4000-8000-000000000000/invoice')).status,
    ).toBe(404);
  });
});

describe('estimasi AI (ADM-10, ADM-11, AUDIT D-04)', () => {
  test.each([
    [5, ['EXPRESS'], 1],
    [5, ['EXPRESS', 'UNYELLOWING'], 3],
    [5, ['EASY', 'FASTTRACK', 'UNYELLOWING'], 4],
    [20, ['EASY'], 14],
    [3, ['EASY', 'UNYELLOWING'], 3],
  ])('applyCaps(%i, %j) = %i', (raw, codes, expected) =>
    expect(applyCaps(raw, codes)).toBe(expected),
  );

  const stubAi = (impl) => {
    const fetchMock = vi.fn(impl);
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  };
  const aiOk = (days) => async () =>
    Response.json({ estimated_days: days, model: 'Linear Regression', train_baseline_days: null });

  test('ADM-10: simpan nilai mentah, kembalikan saran berbatas dan updated_at baru', async () => {
    const fetchMock = stubAi(aiOk(4));
    const order = await newOrder(orderBody({ items: [{ catalog_code: 'EXPRESS', qty: 2 }] }));
    const res = await api.post(`/api/admin/orders/${order.id}/estimate`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      ai_estimate_days: 4,
      suggested_days: 1,
      model: 'Linear Regression',
      updated_at: expect.any(String),
    });
    expect(res.body.updated_at).not.toBe(order.updated_at.toISOString());
    const saved = await prisma.order.findUnique({ where: { id: order.id } });
    expect(saved).toMatchObject({ ai_estimate_days: 4, estimated_days: null });

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe('http://ai.test/predict/duration');
    expect(init.headers['X-Internal-Key']).toBe('test-internal-key');
    const sent = JSON.parse(init.body);
    expect(sent).toEqual({
      services: ['EXPRESS'],
      addons: [],
      fulfillment: 'pickup',
      order_date: order.scheduled_date.toISOString().slice(0, 10),
      pairs: 2,
    });
    // SEC-09: tidak ada data pribadi di fitur.
    expect(init.body).not.toMatch(/Budi|0812|\+62|Contoh/);
  });

  test.each([
    ['timeout/jaringan', async () => Promise.reject(new Error('ECONNREFUSED'))],
    ['5xx', async () => new Response('x', { status: 500 })],
    ['di luar 1–14', aiOk(20)],
    ['bentuk salah', async () => Response.json({ days: 3 })],
  ])(
    'AI gagal (%s): 503 dengan baseline dari est_days_hint, tidak menyimpan (EC-18)',
    async (_n, impl) => {
      stubAi(impl);
      const order = await newOrder(
        orderBody({
          items: [
            { catalog_code: 'EASY', qty: 1 },
            { catalog_code: 'LEATHER', qty: 1 },
          ],
        }),
      );
      const res = await api.post(`/api/admin/orders/${order.id}/estimate`);
      expect(res.status).toBe(503);
      expect(res.body).toEqual({
        error: {
          code: 'AI_UNAVAILABLE',
          message: 'Estimasi otomatis tidak tersedia, isi manual',
          details: [],
        },
        fallback: { baseline_days: 4 },
      });
      expect(
        (await prisma.order.findUnique({ where: { id: order.id } })).ai_estimate_days,
      ).toBeNull();
    },
  );

  test('baseline memakai rata-rata durasi aktual per layanan bila ada data, dibulatkan ke atas', async () => {
    stubAi(async () => Promise.reject(new Error('mati')));
    for (const days of [4, 5]) {
      const o = await newOrder(orderBody({ items: [{ catalog_code: 'EASY', qty: 1 }] }));
      await setStatus(o, 'completed', {
        received_at: new Date('2026-11-01T03:00:00Z'),
        done_at: new Date(Date.parse('2026-11-01T03:00:00Z') + days * 86_400_000),
      });
    }
    const order = await newOrder(orderBody({ items: [{ catalog_code: 'EASY', qty: 1 }] }));
    const res = await api.post(`/api/admin/orders/${order.id}/estimate`);
    expect(res.body.fallback.baseline_days).toBe(5); // rata-rata 4,5 → 5
  });

  test('ADM-10 hanya sebelum diproses', async () => {
    stubAi(aiOk(3));
    const order = await newOrder();
    await setStatus(order, 'processing');
    const res = await api.post(`/api/admin/orders/${order.id}/estimate`);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INVALID_TRANSITION');
  });

  test('ADM-11: pratinjau tanpa menyimpan; item tidak dikenal 422 (AC-04.5)', async () => {
    stubAi(aiOk(5));
    const ok = await api.post('/api/admin/orders/estimate').send({
      items: [
        { catalog_code: 'EASY', qty: 1 },
        { catalog_code: 'FASTTRACK', qty: 1 },
      ],
      fulfillment: 'dropoff',
      scheduled_date: '2026-12-10',
    });
    expect(ok.body).toEqual({
      ai_estimate_days: 5,
      suggested_days: 2,
      model: 'Linear Regression',
    });
    expect(await prisma.order.count()).toBe(0);
    // Metode dan tanggal belum diisi di form: tetap dihitung (default antar sendiri, hari ini WIB).
    const partial = await api
      .post('/api/admin/orders/estimate')
      .send({ items: [{ catalog_code: 'EASY', qty: 1 }] });
    expect(partial.status).toBe(200);
    const bad = await api.post('/api/admin/orders/estimate').send({
      items: [{ catalog_code: 'XYZ', qty: 1 }],
      fulfillment: 'dropoff',
      scheduled_date: '2026-12-10',
    });
    expect(bad.status).toBe(422);
    const empty = await api
      .post('/api/admin/orders/estimate')
      .send({ items: [], fulfillment: 'dropoff', scheduled_date: '2026-12-10' });
    expect(empty.body.error.details[0]).toEqual({
      field: 'items',
      message: 'Pilih minimal satu layanan atau produk',
    });
  });
});

describe('ekstraksi chat WhatsApp & aftercare (ADM-16, ADM-17, ADM-18)', () => {
  const stubAi = (impl) => {
    const fetchMock = vi.fn(impl);
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  };

  test('ADM-18: parse-chat memetakan respons /extract/order dan menandai field belum pasti', async () => {
    const fetchMock = stubAi(async () =>
      Response.json({
        customer_name: 'Budi',
        phone_number: '081234567890',
        shoe_item: '2 pasang sepatu suede',
        shoe_material: 'suede',
        primary_catalog_code: 'DEEP',
        addon_names: ['Unyellowing Treat'],
        delivery_method: 'pickup',
        target_date: null,
        extra_notes: 'Dijemput di Sidoarjo pagi',
      }),
    );

    const text =
      'Halo kak, mau cuci 2 pasang suede plus unyellowing, jemput Sidoarjo pagi atas nama Budi 081234567890';
    const res = await api.post('/api/admin/orders/parse-chat').send({ text });
    expect(res.status).toBe(200);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe('http://ai.test/extract/order');
    expect(init.headers['X-Internal-Key']).toBe('test-internal-key');
    expect(JSON.parse(init.body)).toEqual({ text });
    expect(res.body).toEqual({
      fields: {
        customer: { name: 'Budi', phone: '+6281234567890' },
        items: [
          { catalog_code: 'SUEDE', qty: 2 },
          { catalog_code: 'UNYELLOWING', qty: 2 },
        ],
        fulfillment: 'pickup',
        area: 'sidoarjo',
        scheduled_date: null,
        scheduled_slot: 'morning',
        customer_notes: 'Dijemput di Sidoarjo pagi · Bahan: suede',
      },
      uncertain_fields: ['scheduled_date'],
      confidence: {
        'customer.name': 1,
        'customer.phone': 1,
        items: 1,
        fulfillment: 1,
        area: 1,
        scheduled_date: 0,
        scheduled_slot: 1,
      },
      ambiguous: false,
    });
  });

  test.each([
    ['satu pesanan', 'Cuci 1 pasang atas nama Budi 081200000000', false],
    ['dua nomor berbeda', 'Budi 081200000000, lalu Sari 081300000000 juga mau cuci', true],
    ['nomor sama diulang', '081200000000 ya kak, sekali lagi 081200000000', false],
    ['dua nama', 'Nama: Budi, Deep Clean. Nama: Sari, Easy Clean', true],
    ['kata "namanya" bukan penanda', 'Sepatu namanya Nike, atas nama Budi', false],
  ])('EC-28 hasMultipleOrders: %s', (_n, text, expected) =>
    expect(hasMultipleOrders(text)).toBe(expected),
  );

  test.each([
    // Respons nyata model tim Gen AI untuk "2 pasang sepatu suede plus unyellowing".
    ['suede', 'mau cuci 2 pasang sepatu suede plus unyellowing', ['SUEDE', 'UNYELLOWING'], []],
    // Tanpa petunjuk bahan: layanan dasar kosong dan `items` ditandai tidak yakin.
    [null, 'mau unyellowing 1 pasang', ['UNYELLOWING'], ['items']],
  ])(
    'ADM-18: model menjawab UNYELLOW (bahan %s) jadi layanan dasar + add-on',
    async (material, text, codes, uncertainItems) => {
      stubAi(async () =>
        Response.json({ primary_catalog_code: 'UNYELLOW', shoe_material: material }),
      );
      const res = await api.post('/api/admin/orders/parse-chat').send({ text });
      expect(res.body.fields.items.map((i) => i.catalog_code)).toEqual(codes);
      expect(res.body.uncertain_fields.filter((f) => f === 'items')).toEqual(uncertainItems);
    },
  );

  test('ADM-18: chat berisi beberapa pesanan ditandai ambiguous (EC-28)', async () => {
    stubAi(async () => Response.json({ customer_name: 'Budi', phone_number: '081200000000' }));
    const res = await api.post('/api/admin/orders/parse-chat').send({
      text: 'Budi 081200000000 mau Deep Clean. Sari 081300000000 mau Easy Clean',
    });
    expect(res.status).toBe(200);
    expect(res.body.ambiguous).toBe(true);
    expect(res.body.fields.customer.name).toBe('Budi');
  });

  test('ADM-18: teks kosong 422, API AI gagal 503', async () => {
    expect((await api.post('/api/admin/orders/parse-chat').send({ text: '   ' })).status).toBe(422);
    stubAi(async () => new Response('down', { status: 502 }));
    const fail = await api.post('/api/admin/orders/parse-chat').send({ text: 'Cuci sepatu' });
    expect(fail.status).toBe(503);
    expect(fail.body.error.code).toBe('AI_UNAVAILABLE');
  });

  test('ADM-16 & ADM-17: buat draf aftercare (nama depan saja), batas 5 draf, dan tandai disalin', async () => {
    const order = await newOrder();
    // Belum Selesai ditolak 422
    expect((await api.post(`/api/admin/orders/${order.id}/aftercare`)).status).toBe(422);

    await setStatus(order, 'done');
    const fetchMock = stubAi(async () =>
      Response.json({ message: 'Halo Budi, sepatu Anda sudah bersih!', model: 'genai' }),
    );

    const created = await api.post(`/api/admin/orders/${order.id}/aftercare`);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      order_id: order.id,
      content: 'Halo Budi, sepatu Anda sudah bersih!',
      model_name: 'genai',
      copied_at: null,
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe('http://ai.test/generate/aftercare');
    expect(init.headers['X-Internal-Key']).toBe('test-internal-key');
    const items = await prisma.orderItem.findMany({ where: { order_id: order.id } });
    expect(JSON.parse(init.body)).toEqual({
      first_name: 'Budi',
      services: items.filter((i) => i.item_type === 'service').map((i) => i.catalog_code),
      material_notes: [],
    });
    // AC-06.3: tanpa telepon, catatan pembeli, atau kode pesanan.
    expect(init.body).not.toMatch(/0812|\+62|LS-/);

    const patched = await api
      .patch(`/api/admin/aftercare/${created.body.id}`)
      .send({ copied: true, content: 'Halo Budi, pesan diedit!' });
    expect(patched.status).toBe(200);
    expect(patched.body.content).toBe('Halo Budi, pesan diedit!');
    expect(patched.body.copied_at).toEqual(expect.any(String));

    // Buat 4 draf lagi hingga batas 5, lalu ke-6 ditolak 422
    for (let i = 0; i < 4; i++) {
      expect((await api.post(`/api/admin/orders/${order.id}/aftercare`)).status).toBe(201);
    }
    const over = await api.post(`/api/admin/orders/${order.id}/aftercare`);
    expect(over.status).toBe(422);
    expect(over.body.error.details[0].field).toBe('aftercare');
  });

  test('ADM-16: dua klik bersamaan di draf ke-5 hanya menyimpan satu (AC-06.6)', async () => {
    const order = await newOrder();
    await setStatus(order, 'done');
    await prisma.aftercareMessage.createMany({
      data: Array.from({ length: 4 }, () => ({
        order_id: order.id,
        content: 'x',
        model_name: 'm',
      })),
    });
    // Penghalang: AI baru menjawab setelah kedua permintaan lolos pemeriksaan awal, supaya balapan
    // benar-benar terjadi di langkah simpan.
    let release;
    const bothCalled = new Promise((resolve) => (release = resolve));
    let calls = 0;
    stubAi(async () => {
      if (++calls === 2) release();
      await bothCalled;
      return Response.json({ message: 'Halo Budi', model: 'm' });
    });
    const results = await Promise.all([
      api.post(`/api/admin/orders/${order.id}/aftercare`),
      api.post(`/api/admin/orders/${order.id}/aftercare`),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 422]);
    expect(await prisma.aftercareMessage.count({ where: { order_id: order.id } })).toBe(5);
  });

  test('ADM-16: AI gagal 503 dengan pesan AC-06.6, tidak menyimpan', async () => {
    const order = await newOrder();
    await setStatus(order, 'done');
    stubAi(async () => new Response('down', { status: 503 }));
    const res = await api.post(`/api/admin/orders/${order.id}/aftercare`);
    expect(res.status).toBe(503);
    expect(res.body.error).toEqual({
      code: 'AI_UNAVAILABLE',
      message: 'Draft tidak tersedia saat ini.',
      details: [],
    });
    expect(await prisma.aftercareMessage.count()).toBe(0);
  });
});

describe('dasbor (ADM-21, BR-12, BR-13, AC-05.x)', () => {
  /** Pesanan dengan stempel waktu terkontrol. */
  async function seedOrder(customerId, { items, ...fields }) {
    const lines = items.map(([code, type, price, qty]) => ({
      item_type: type,
      catalog_code: code,
      name_snapshot: code,
      unit_price_snapshot: price,
      qty,
      line_total: price * qty,
    }));
    const subtotal = lines.reduce((s, l) => s + l.line_total, 0);
    const shipping = fields.fulfillment === 'pickup' ? 5000 : 0;
    return prisma.order.create({
      data: {
        code: `LS-${Math.random().toString(36).slice(2, 10).toUpperCase().padEnd(8, 'A')}`,
        customer_id: customerId,
        source: 'admin_manual',
        order_type: 'treatment',
        customer_name_snapshot: 'Dummy',
        area: fields.fulfillment === 'pickup' ? 'sidoarjo' : null,
        scheduled_date: new Date('2026-11-10T00:00:00Z'),
        scheduled_slot: 'morning',
        subtotal_idr: subtotal,
        shipping_idr: shipping,
        total_idr: subtotal + shipping,
        ...fields,
        items: { create: lines },
      },
    });
  }

  beforeEach(async () => {
    const c = await prisma.customer.create({
      data: { name: 'Dummy', phone_e164: '+6281200000099' },
    });
    // Selasa 10 Nov 00:30 WIB (masih Senin 9 Nov dalam UTC): uji zona waktu (EC-25).
    await seedOrder(c.id, {
      status: 'completed',
      fulfillment: 'pickup',
      created_at: new Date('2026-11-09T17:30:00Z'),
      received_at: new Date('2026-11-10T01:00:00Z'),
      done_at: new Date('2026-11-12T03:00:00Z'),
      estimated_days: 3,
      ai_estimate_days: 2,
      items: [
        ['EASY', 'service', 15000, 1],
        ['UNYELLOWING', 'addon', 25000, 1],
      ],
    });
    // Sabtu 14 Nov 17:00 WIB.
    await seedOrder(c.id, {
      status: 'received',
      fulfillment: 'dropoff',
      created_at: new Date('2026-11-14T10:00:00Z'),
      received_at: new Date('2026-11-15T02:00:00Z'),
      items: [['DEEP', 'service', 25000, 2]],
    });
    // Produk saja: dihitung di total, tidak di jam tersibuk dan durasi.
    await seedOrder(c.id, {
      status: 'completed',
      order_type: 'product_only',
      fulfillment: 'dropoff',
      created_at: new Date('2026-11-20T05:00:00Z'),
      received_at: new Date('2026-11-20T05:00:00Z'),
      done_at: new Date('2026-11-20T06:00:00Z'),
      items: [['SHOE_CLEANER', 'product', 15000, 1]],
    });
    // Dikecualikan: batal, menunggu konfirmasi, di luar periode.
    await seedOrder(c.id, {
      status: 'cancelled',
      fulfillment: 'pickup',
      received_at: new Date('2026-11-11T02:00:00Z'),
      items: [['EASY', 'service', 15000, 5]],
    });
    await seedOrder(c.id, {
      status: 'pending_confirmation',
      fulfillment: 'pickup',
      items: [['EASY', 'service', 15000, 1]],
    });
    await seedOrder(c.id, {
      status: 'received',
      fulfillment: 'pickup',
      received_at: new Date('2026-12-01T02:00:00Z'),
      items: [['EASY', 'service', 15000, 1]],
    });
  });

  const dash = (query) => api.get('/api/admin/dashboard').query(query);

  test('angka November sesuai rumus', async () => {
    const res = await dash({ from: '2026-11-01', to: '2026-11-30' });
    expect(res.status).toBe(200);
    const b = res.body;
    expect(b.period).toEqual({ from: '2026-11-01', to: '2026-11-30' });
    expect(b.has_data).toBe(true);
    expect(b.totals).toEqual({
      orders: 3,
      revenue_idr: 45000 + 50000 + 15000,
      by_status: { received: 1, processing: 0, done: 0, completed: 2 },
    });
    const s = b.totals.by_status;
    expect(s.received + s.processing + s.done + s.completed).toBe(b.totals.orders);
    expect(b.top_services).toEqual([
      { code: 'DEEP', name: 'Deep Clean', pairs: 2, revenue_idr: 50000 },
      { code: 'EASY', name: 'Easy Clean', pairs: 1, revenue_idr: 15000 },
    ]);
    expect(b.fulfillment_share.pickup).toBeCloseTo(1 / 3);
    expect(b.fulfillment_share.dropoff).toBeCloseTo(2 / 3);
    expect(b.busiest.by_weekday).toHaveLength(7);
    expect(b.busiest.by_weekday.filter((d) => d.orders)).toEqual([
      { day: 'Tue', orders: 1 },
      { day: 'Sat', orders: 1 },
    ]);
    expect(b.busiest.by_hour).toHaveLength(24);
    expect(b.busiest.by_hour.filter((h) => h.orders)).toEqual([
      { hour: 0, orders: 1 },
      { hour: 17, orders: 1 },
    ]);
    expect(b.duration).toEqual({
      avg_actual_days: 2,
      avg_estimated_days: 3,
      avg_ai_estimated_days: 2,
    });
  });

  test('filter layanan menghitung pesanan utuh dan mengecualikan produk saja (AC-05.10)', async () => {
    const b = (await dash({ from: '2026-11-01', to: '2026-11-30', service: 'EASY' })).body;
    expect(b.totals).toMatchObject({ orders: 1, revenue_idr: 45000 });
    expect(b.top_services).toEqual([
      { code: 'EASY', name: 'Easy Clean', pairs: 1, revenue_idr: 15000 },
    ]);
  });

  test('periode kosong: has_data false, nol dan null (AC-05.8)', async () => {
    const b = (await dash({ from: '2026-01-01', to: '2026-01-31' })).body;
    expect(b).toMatchObject({
      has_data: false,
      totals: {
        orders: 0,
        revenue_idr: 0,
        by_status: { received: 0, processing: 0, done: 0, completed: 0 },
      },
      top_services: [],
      fulfillment_share: { pickup: 0, dropoff: 0 },
      duration: { avg_actual_days: null, avg_estimated_days: null, avg_ai_estimated_days: null },
    });
    expect(b.busiest.by_weekday.every((d) => d.orders === 0)).toBe(true);
  });

  test('validasi query 422', async () => {
    expect((await dash({ from: '2026-11-30', to: '2026-11-01' })).status).toBe(422);
    expect((await dash({ to: '2026-11-01' })).status).toBe(422);
    const addon = await dash({ from: '2026-11-01', to: '2026-11-30', service: 'UNYELLOWING' });
    expect(addon.body.error.details[0].field).toBe('service');
  });
});
