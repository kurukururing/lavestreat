import sharp from 'sharp';
import { beforeEach, describe, expect, test } from 'vitest';
import { addDays, jakartaDate } from '../src/lib/time.js';
import { fakeJpeg, jpegWithGps, pngImage } from './helpers/images.js';
import {
  freshIp,
  makeApp,
  orderBody,
  postOrder,
  prisma,
  request,
  resetData,
} from './helpers/app.js';

const app = makeApp();
beforeEach(resetData);

describe('PUB-01 GET /api/public/catalog', () => {
  test('katalog aktif, ongkir, slot, max_advance_days tanpa field internal', async () => {
    const res = await request(app).get('/api/public/catalog');
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(13);
    expect(res.body.items[0]).toEqual({
      code: 'EASY',
      type: 'service',
      name: 'Easy Clean',
      description: null,
      price_idr: 15000,
      unit: 'per pasang',
    });
    expect(res.body.shipping).toEqual({ sidoarjo: 5000, surabaya: 10000, dropoff: 0 });
    expect(res.body.slots.map((s) => s.code)).toEqual(['morning', 'noon', 'evening']);
    expect(res.body.max_advance_days).toBe(30);
  });

  test('item nonaktif tidak tampil', async () => {
    await prisma.catalogItem.update({ where: { code: 'BOOTS' }, data: { active: false } });
    try {
      const res = await request(app).get('/api/public/catalog');
      expect(res.body.items.map((i) => i.code)).not.toContain('BOOTS');
    } finally {
      await prisma.catalogItem.update({ where: { code: 'BOOTS' }, data: { active: true } });
    }
  });
});

describe('PUB-02 POST /api/public/orders', () => {
  test('201: total dihitung server, status awal, riwayat, pelanggan ternormalisasi', async () => {
    const res = await postOrder(app, { ...orderBody(), total_idr: 1, subtotal_idr: 1 });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      code: expect.stringMatching(/^LS-[A-HJKMNP-Z2-9]{8}$/),
      status: 'pending_confirmation',
      subtotal_idr: 40000,
      shipping_idr: 5000,
      total_idr: 45000,
    });
    const order = await prisma.order.findUnique({
      where: { code: res.body.code },
      include: { customer: true, items: true, status_history: true },
    });
    expect(order.source).toBe('public');
    expect(order.customer.phone_e164).toBe('+6281200000000');
    expect(order.items).toHaveLength(2);
    expect(order.status_history).toMatchObject([
      { from_status: null, to_status: 'pending_confirmation' },
    ]);
    // SEC-04: IP hanya sebagai hash.
    expect(order.client_ip_hash).toMatch(/^[0-9a-f]{64}$/);
  });

  test('antar sendiri: area dan alamat diabaikan, ongkir 0', async () => {
    const res = await postOrder(
      app,
      orderBody({ fulfillment: 'dropoff', area: null, address_text: null }),
    );
    expect(res.status).toBe(201);
    expect(res.body.shipping_idr).toBe(0);
  });

  test('pelanggan dicocokkan lewat nomor, nama mengikuti pesanan terbaru (BR-06)', async () => {
    await postOrder(app);
    await postOrder(
      app,
      orderBody({ customer: { name: 'Budi Baru', phone: '+62 812-0000-0000' } }),
    );
    const customers = await prisma.customer.findMany();
    expect(customers).toHaveLength(1);
    expect(customers[0].name).toBe('Budi Baru');
    const snapshots = (await prisma.order.findMany()).map((o) => o.customer_name_snapshot).sort();
    expect(snapshots).toEqual(['Budi Baru', 'Budi Contoh']);
  });

  test('Idempotency-Key yang sama: 200, isi sama, tidak ada pesanan baru (AC-01.6)', async () => {
    const first = await postOrder(app, orderBody(), { 'Idempotency-Key': 'kunci-1' });
    const again = await postOrder(app, orderBody(), { 'Idempotency-Key': 'kunci-1' });
    expect(first.status).toBe(201);
    expect(again.status).toBe(200);
    expect(again.body).toEqual(first.body);
    expect(await prisma.order.count()).toBe(1);
  });

  test('honeypot terisi: 201 palsu dan tidak menyimpan apa pun (GAP-11)', async () => {
    const res = await postOrder(app, orderBody({ website: 'http://spam.example' }));
    expect(res.status).toBe(201);
    expect(res.body.code).toMatch(/^LS-/);
    expect(await prisma.order.count()).toBe(0);
    expect(await prisma.customer.count()).toBe(0);
  });

  test('422 dengan galat per field berpath penuh', async () => {
    const res = await postOrder(
      app,
      orderBody({
        customer: { name: 'Budi', phone: '12345' },
        items: [
          { catalog_code: 'EASY', qty: 1 },
          { catalog_code: 'FASTTRACK', qty: 2 },
        ],
      }),
    );
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual([
      { field: 'customer.phone', message: 'Nomor WhatsApp tidak valid.' },
    ]);
    // Aturan item dicek setelah nomor valid.
    const items = await postOrder(
      app,
      orderBody({
        items: [
          { catalog_code: 'EASY', qty: 1 },
          { catalog_code: 'FASTTRACK', qty: 2 },
        ],
      }),
    );
    expect(items.body.error.details[0].field).toBe('items[1].qty');
  });

  test.each([
    ['tanggal lampau', { scheduled_date: addDays(jakartaDate(), -1) }, 'scheduled_date'],
    ['lebih dari 30 hari', { scheduled_date: addDays(jakartaDate(), 31) }, 'scheduled_date'],
    ['jemput tanpa alamat', { address_text: '' }, 'address_text'],
    ['jemput tanpa area', { area: null }, 'area'],
    ['item kosong', { items: [] }, 'items'],
  ])('422 %s (AC-01.3, AC-01.4)', async (_n, override, field) => {
    const res = await postOrder(app, orderBody(override));
    expect(res.status).toBe(422);
    expect(res.body.error.details.map((d) => d.field)).toContain(field);
    expect(await prisma.order.count()).toBe(0);
  });

  test('multipart dengan foto: disimpan JPEG tanpa EXIF/GPS, ≤ 1600 px (AC-01.7, AC-03.2)', async () => {
    const res = await request(app)
      .post('/api/public/orders')
      .set('X-Forwarded-For', freshIp())
      .field('data', JSON.stringify(orderBody()))
      .attach('files[]', await jpegWithGps(), 'sepatu.jpg')
      .attach('files[]', await pngImage(), 'sepatu.png');
    expect(res.status).toBe(201);
    const photos = await prisma.orderPhoto.findMany({ include: { blob: true } });
    expect(photos).toHaveLength(2);
    for (const p of photos) {
      expect(p).toMatchObject({
        kind: 'before_customer',
        uploaded_by: 'customer',
        mime: 'image/jpeg',
      });
      const meta = await sharp(Buffer.from(p.blob.data)).metadata();
      expect(meta.format).toBe('jpeg');
      expect(meta.exif).toBeUndefined();
      expect(Math.max(meta.width, meta.height)).toBeLessThanOrEqual(1600);
    }
  });

  test('satu berkas palsu menolak seluruh pesanan (EC-15, magic bytes)', async () => {
    const res = await request(app)
      .post('/api/public/orders')
      .set('X-Forwarded-For', freshIp())
      .field('data', JSON.stringify(orderBody()))
      .attach('files[]', await pngImage(), 'ok.png')
      .attach('files[]', fakeJpeg(), 'palsu.jpg');
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('UPLOAD_INVALID');
    expect(res.body.error.details[0].field).toBe('files');
    expect(await prisma.order.count()).toBe(0);
  });

  test('lebih dari 3 foto dan lebih dari 5 MB ditolak UPLOAD_INVALID', async () => {
    const img = await pngImage();
    let req = request(app).post('/api/public/orders').set('X-Forwarded-For', freshIp());
    req = req.field('data', JSON.stringify(orderBody()));
    for (let i = 0; i < 4; i++) req = req.attach('files[]', img, `f${i}.png`);
    expect((await req).body.error.code).toBe('UPLOAD_INVALID');

    const big = await request(app)
      .post('/api/public/orders')
      .set('X-Forwarded-For', freshIp())
      .field('data', JSON.stringify(orderBody()))
      .attach('files[]', Buffer.alloc(5 * 1024 * 1024 + 1), 'besar.jpg');
    expect(big.body.error.code).toBe('UPLOAD_INVALID');
    expect(await prisma.order.count()).toBe(0);
  });

  test('body multipart lebih dari 4 MB ditolak sebelum diurai (batas body Vercel)', async () => {
    let req = request(app).post('/api/public/orders').set('X-Forwarded-For', freshIp());
    req = req.field('data', JSON.stringify(orderBody()));
    // Dua berkas masing-masing 2,5 MB: tiap berkas dan jumlahnya sah, tapi totalnya 5 MB.
    for (let i = 0; i < 2; i++)
      req = req.attach('files[]', Buffer.alloc(2.5 * 1024 * 1024), `f${i}.jpg`);
    const res = await req;
    expect(res.status).toBe(422);
    expect(res.body.error).toMatchObject({
      code: 'UPLOAD_INVALID',
      message: 'Total ukuran unggahan lebih dari 4 MB.',
    });
    expect(await prisma.order.count()).toBe(0);
  });

  test('rate limit 5 per jam per IP, IP lain tidak terpengaruh (SEC-04, trust proxy)', async () => {
    const ip = freshIp();
    const send = (from) =>
      request(app).post('/api/public/orders').set('X-Forwarded-For', from).send({});
    for (let i = 0; i < 5; i++) expect((await send(ip)).status).toBe(422);
    const blocked = await send(ip);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toEqual({
      code: 'RATE_LIMITED',
      message: 'Terlalu banyak percobaan, coba lagi beberapa menit lagi.',
    });
    expect((await send(freshIp())).status).toBe(422);
  });
});

describe('PUB-03 GET /api/public/orders/{code}', () => {
  test('DTO whitelist: tanpa telepon, email, alamat, koordinat, catatan internal, uuid', async () => {
    const created = await postOrder(
      app,
      orderBody({
        customer: { name: 'Budi Contoh', phone: '081200000000', email: 'budi@contoh.test' },
      }),
    );
    const order = await prisma.order.update({
      where: { code: created.body.code },
      data: { internal_notes: 'RAHASIA-INTERNAL' },
    });
    const res = await request(app).get(`/api/public/orders/${created.body.code.toLowerCase()}`);
    expect(res.status).toBe(200);
    expect(Object.keys(res.body).sort()).toEqual(
      [
        'area',
        'code',
        'customer_name_masked',
        'estimated_days',
        'estimated_done_date',
        'fulfillment',
        'invoice_available',
        'items',
        'order_type',
        'photos',
        'scheduled_date',
        'scheduled_slot',
        'status',
        'status_label',
        'total_idr',
      ].sort(),
    );
    const text = JSON.stringify(res.body);
    for (const secret of ['6281200000000', 'budi@contoh.test', 'Jl. Contoh', 'RAHASIA', order.id]) {
      expect(text).not.toContain(secret);
    }
    expect(res.body).toMatchObject({
      status: 'pending_confirmation',
      status_label: 'Menunggu konfirmasi',
      customer_name_masked: 'Budi C.',
      estimated_days: null,
      estimated_done_date: null,
      items: [
        { name: 'Easy Clean', qty: 1 },
        { name: 'Unyellowing Treat', qty: 1 },
      ],
      total_idr: 45000,
      photos: [],
      invoice_available: false,
    });
  });

  test('estimasi tampil setelah dikonfirmasi (BR-09)', async () => {
    const { body } = await postOrder(app);
    await prisma.order.update({
      where: { code: body.code },
      data: {
        status: 'received',
        received_at: new Date('2026-12-01T03:00:00Z'),
        estimated_days: 3,
      },
    });
    const res = await request(app).get(`/api/public/orders/${body.code}`);
    expect(res.body).toMatchObject({ estimated_days: 3, estimated_done_date: '2026-12-04' });
  });

  test('format salah dan tidak ditemukan memberi pesan identik (AC-01.9)', async () => {
    const wrong = await request(app)
      .get('/api/public/orders/abc')
      .set('X-Forwarded-For', freshIp());
    const missing = await request(app)
      .get('/api/public/orders/LS-ABCDEFGH')
      .set('X-Forwarded-For', freshIp());
    expect(wrong.status).toBe(404);
    expect(missing.status).toBe(404);
    expect(wrong.body).toEqual(missing.body);
    expect(wrong.body.error.message).toBe('ID pesanan tidak ditemukan. Periksa kembali.');
  });

  test('lebih dari 15 ID tidak ditemukan memblokir IP (SEC-04)', async () => {
    const ip = freshIp();
    const get = () => request(app).get('/api/public/orders/LS-ABCDEFGH').set('X-Forwarded-For', ip);
    for (let i = 0; i < 16; i++) expect((await get()).status).toBe(404);
    expect((await get()).status).toBe(429);
  });
});
