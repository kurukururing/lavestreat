import { expect, test } from '@playwright/test';

import { tomorrowJakarta, useFreshIp, visible } from './helpers.js';

const next = (page) => visible(page.getByRole('button', { name: 'Lanjutkan' })).click();

test('7.1 pembeli memesan lalu 7.3 melacak tanpa melihat data kontak', async ({ page }) => {
  await useFreshIp(page);
  // Dibuka langsung, bukan lewat navigasi: menguji fallback SPA Express.
  await page.goto('/pesan');
  await expect(page.getByRole('heading', { level: 1, name: 'Pesan cuci sepatu' })).toHaveCount(1);

  await page.getByRole('button', { name: 'Tambah Easy Clean' }).click();
  await next(page);
  await page.getByRole('radio', { name: /Antar sendiri/ }).click();
  await next(page);
  await page.getByLabel('Nama lengkap').fill('Budi Contoh');
  await page.getByLabel('Nomor WhatsApp').fill('081200000000');
  await page.getByLabel('Tanggal').fill(tomorrowJakarta());
  await page.getByRole('radio', { name: /SIANG/ }).click();
  await next(page);

  await expect(page.getByRole('heading', { name: 'Periksa pesanan Anda' })).toBeVisible();
  await visible(page.getByRole('button', { name: 'Kirim Pesanan' })).click();

  await expect(page.getByRole('heading', { name: 'Pesanan terkirim' })).toBeVisible();
  const code = (
    await page
      .getByText(/^LS-[A-Z2-9]{8}$/)
      .first()
      .textContent()
  ).trim();
  // Total dari server: Easy Clean 15.000 + antar sendiri 0 (AC-01.5).
  const summary = page.getByRole('region', { name: 'Ringkasan' });
  await expect(summary.getByText('Rp15.000').first()).toBeVisible();

  // 7.3: huruf kecil tanpa awalan tetap ditemukan (normalisasi ID).
  await page.goto(`/lacak?id=${code.slice(3).toLowerCase()}`);
  await expect(page.getByRole('heading', { name: code })).toBeVisible();
  await expect(page.getByText('Menunggu konfirmasi pemilik')).toBeVisible();
  // AC-01.8: halaman publik tidak memuat nomor telepon.
  await expect(page.locator('body')).not.toContainText('081200000000');
});

test('ID salah format dan ID tidak ada memberi pesan identik (AC-01.9)', async ({ page }) => {
  await useFreshIp(page);
  const message = 'ID pesanan tidak ditemukan. Periksa kembali.';
  await page.goto('/lacak?id=abc');
  await expect(page.getByText(message)).toBeVisible();
  await page.goto('/lacak?id=LS-ZZZZZZZZ');
  await expect(page.getByText(message)).toBeVisible();
});

test('rute SPA dibuka langsung, /api tak dikenal tetap JSON 404', async ({ page, request }) => {
  await page.goto('/privasi');
  // Tepat satu h1 di tiap viewport (ponsel: h1 sr-only, desktop: PageHeader).
  await expect(page.getByRole('heading', { level: 1, name: 'Kebijakan privasi' })).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Data yang dikumpulkan' })).toBeVisible();

  // Rute admin tanpa sesi diarahkan ke login, bukan 404.
  await page.goto('/admin/pesanan');
  await expect(page.getByRole('heading', { name: 'Masuk ke panel pemilik' })).toBeVisible();

  const res = await request.get('/api/tidak-ada');
  expect(res.status()).toBe(404);
  expect((await res.json()).error.code).toBe('NOT_FOUND');
});
