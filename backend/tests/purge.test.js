import { beforeEach, describe, expect, test } from 'vitest';
import { purgeDummyData } from '../prisma/purge.js';
import { pngImage } from './helpers/images.js';
import { adminCookie, makeApp, orderBody, prisma, request, resetData } from './helpers/app.js';

const app = makeApp();

describe('data:purge (BR-11, AUDIT D-06, DATABASE 9.3)', () => {
  beforeEach(resetData);

  test('mengosongkan tabel transaksi, katalog dan admin tetap, item nonaktif tetap nonaktif', async () => {
    await adminCookie(app);
    await request(app)
      .post('/api/public/orders')
      .set('X-Forwarded-For', '203.0.113.90')
      .field('data', JSON.stringify(orderBody()))
      .attach('files[]', await pngImage(), 'a.png');
    await prisma.catalogItem.update({ where: { code: 'SHOE_REFRESHER' }, data: { active: false } });
    const catalogBefore = await prisma.catalogItem.count();

    const deleted = await purgeDummyData(prisma);

    expect(deleted).toMatchObject({ orders: 1, customers: 1, order_photos: 1, photo_blobs: 1 });
    expect(deleted.order_items).toBeGreaterThan(0);
    expect(deleted.order_status_history).toBe(1);
    for (const model of [
      'order',
      'orderItem',
      'orderPhoto',
      'photoBlob',
      'orderStatusHistory',
      'customer',
    ]) {
      expect(await prisma[model].count()).toBe(0);
    }
    expect(await prisma.catalogItem.count()).toBe(catalogBefore);
    expect(await prisma.adminUser.count()).toBeGreaterThan(0);
    const refresher = await prisma.catalogItem.findUnique({ where: { code: 'SHOE_REFRESHER' } });
    expect(refresher.active).toBe(false);
    await prisma.catalogItem.update({ where: { code: 'SHOE_REFRESHER' }, data: { active: true } });
  });

  test('aman dijalankan pada database yang sudah kosong', async () => {
    expect(Object.values(await purgeDummyData(prisma)).every((n) => n === 0)).toBe(true);
  });
});
