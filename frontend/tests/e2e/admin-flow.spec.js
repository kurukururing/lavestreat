import { readFile } from 'node:fs/promises';

import { expect, test } from '@playwright/test';

import { createPendingOrder, jpegFile, login, useFreshIp, visible } from './helpers.js';

async function upload(page, group, file) {
  const section = page.getByRole('region', { name: group });
  await section.locator('input[type="file"]').setInputFiles(file);
  await expect(page.getByText('Foto diunggah.').first()).toBeVisible();
  await expect(section.getByRole('img').first()).toBeVisible();
}

async function advance(page, label, toast) {
  await visible(page.getByRole('button', { name: label })).click();
  await expect(page.getByText(toast).first()).toBeVisible();
}

test('7.2 pemilik mengonfirmasi, memproses dengan foto, sampai nota PDF', async ({
  page,
  request,
}) => {
  const code = await createPendingOrder(request);
  await useFreshIp(page);

  // Dibuka langsung tanpa sesi: login lalu kembali ke halaman yang diminta (AC-02.1).
  await page.goto('/admin/pesanan');
  await login(page);
  await expect(page.getByRole('heading', { name: 'Antrean pesanan' })).toBeVisible();
  await visible(page.getByRole('link', { name: code })).click();
  await expect(page.getByRole('heading', { level: 1, name: new RegExp(code) })).toBeVisible();

  // Layanan AI mati di e2e: estimasi otomatis gagal, baseline hanya saran (AC-04.4).
  await expect(page.getByText('Estimasi otomatis tidak tersedia, isi manual.')).toBeVisible();
  await page.getByRole('button', { name: /Gunakan saran baseline/ }).click();
  await advance(page, 'Konfirmasi pesanan', 'Pesanan dikonfirmasi. Status Diterima.');

  await upload(page, 'Sebelum cuci', await jpegFile('sebelum.jpg', '#884422'));
  await advance(page, 'Tandai Diproses', 'Status diubah ke Diproses.');
  await upload(page, 'Sesudah cuci', await jpegFile('sesudah.jpg', '#eeeeee'));
  await advance(page, 'Tandai Selesai', 'Status diubah ke Selesai.');

  // Foto lengkap, jadi tidak ada konfirmasi peringatan (AC-03.5): PDF langsung terunduh.
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Unduh PDF' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe(`nota-${code}.pdf`);
  const pdf = await readFile(await download.path());
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');

  // 7.3 setelah Selesai: pembeli melihat status dan foto, masih tanpa nomor telepon.
  await page.goto(`/lacak?id=${code}`);
  await expect(page.getByRole('heading', { name: code })).toBeVisible();
  await expect(page.locator('body')).not.toContainText('081300000000');
});
