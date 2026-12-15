import { ADMIN_PHOTO_MAX_PER_KIND } from '../../config/constants.js';
import { fieldError, notFound } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { processPhotos, uploadInvalid } from './process.js';

// Antarmuka kecil (save, read, delete) agar penyimpanan bisa dipindah ke object storage tanpa
// menyentuh route (ARCHITECTURE 4.7). Daftar foto tidak pernah memuat bytea.

/** Kolom ringkasan foto tanpa bytea; dipakai juga oleh detail pesanan. */
export const PHOTO_SUMMARY = {
  id: true,
  kind: true,
  mime: true,
  size_bytes: true,
  uploaded_by: true,
  created_at: true,
};
const CLOSED = new Set(['completed', 'cancelled']);
const closedError = () =>
  fieldError('status', 'Pesanan sudah selesai diproses, foto tidak dapat diubah');

async function loadOpenOrder(orderId) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: { status: true } });
  if (!order) throw notFound();
  if (CLOSED.has(order.status)) throw closedError();
}

/** ADM-12: unggah foto before/after, maks. 5 per jenis, atomik (EC-15). */
export async function savePhotos(orderId, kind, files = []) {
  if (kind !== 'before' && kind !== 'after')
    throw fieldError('kind', 'Pilih foto before atau after.');
  await loadOpenOrder(orderId);
  if (files.length === 0) throw uploadInvalid('Pilih minimal satu foto.');
  const existing = await prisma.orderPhoto.count({ where: { order_id: orderId, kind } });
  if (existing + files.length > ADMIN_PHOTO_MAX_PER_KIND) {
    throw uploadInvalid(`Maksimal ${ADMIN_PHOTO_MAX_PER_KIND} foto per jenis.`);
  }
  const processed = await processPhotos(files);
  return prisma.$transaction(
    processed.map((p) =>
      prisma.orderPhoto.create({
        data: {
          order_id: orderId,
          kind,
          storage_key: p.storage_key,
          mime: p.mime,
          size_bytes: p.size_bytes,
          uploaded_by: 'admin',
          blob: { create: { data: p.data } },
        },
        select: PHOTO_SUMMARY,
      }),
    ),
  );
}

/** ADM-13: hapus selama belum Diambil/Diantar (AC-03.3); cancelled diperlakukan sama. */
export async function deletePhoto(orderId, photoId) {
  const photo = await prisma.orderPhoto.findFirst({
    where: { id: photoId, order_id: orderId },
    select: { id: true },
  });
  if (!photo) throw notFound();
  await loadOpenOrder(orderId);
  await prisma.orderPhoto.delete({ where: { id: photoId } }); // photo_blobs ikut terhapus (CASCADE)
}

/**
 * Isi JPEG satu foto milik pesanan. Satu-satunya tempat bytea dibaca (DATABASE 7.1).
 * @param {{ orderId: string, photoId: string, kinds?: string[] }} where
 * @returns {Promise<Buffer | null>}
 */
export async function readPhoto({ orderId, photoId, kinds }) {
  const blob = await prisma.photoBlob.findFirst({
    where: {
      photo_id: photoId,
      photo: { order_id: orderId, ...(kinds && { kind: { in: kinds } }) },
    },
    select: { data: true },
  });
  return blob ? Buffer.from(blob.data) : null;
}

/** Foto pertama per jenis untuk nota, termasuk isinya. */
export async function firstPhotoData(orderId, kind) {
  const photo = await prisma.orderPhoto.findFirst({
    where: { order_id: orderId, kind },
    orderBy: { created_at: 'asc' },
    select: { blob: { select: { data: true } } },
  });
  return photo?.blob ? Buffer.from(photo.blob.data) : null;
}

/** Kirim JPEG privat (SEC-07): tidak di-cache bersama, nama berkas aman. */
export function sendJpeg(res, data, photoId) {
  res.set({
    'Content-Type': 'image/jpeg',
    'Cache-Control': 'private, max-age=300',
    'Content-Disposition': `inline; filename="foto-${photoId}.jpg"`,
  });
  res.send(data);
}
