import { randomUUID } from 'node:crypto';
import { fileTypeFromBuffer } from 'file-type';
import multer from 'multer';
import sharp from 'sharp';
import { MULTIPART_MAX_BYTES, PHOTO_MAX_BYTES } from '../../config/constants.js';
import { AppError } from '../../lib/errors.js';

const ACCEPTED = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_SIDE = 1600;
// PNG polos 5 MB bisa berukuran 16.000² px (±1 GB saat di-decode) dan membuat instance 512 MB
// crash. 40 MP masih memuat foto kamera ponsel umum (klien juga sudah memperkecil ke 1600 px).
const MAX_INPUT_PIXELS = 40_000_000;

/** 422 UPLOAD_INVALID: pesan utama juga spesifik karena form pembeli menampilkannya langsung. */
export const uploadInvalid = (message, field = 'files') =>
  new AppError(422, 'UPLOAD_INVALID', message, [{ field, message }]);

/**
 * Satu fungsi untuk foto admin dan pembeli (ARCHITECTURE 4.7): magic bytes (bukan ekstensi atau
 * Content-Type klien), putar sesuai orientasi, buang seluruh metadata termasuk EXIF/GPS, sisi
 * terpanjang ≤ 1600 px, keluaran selalu JPEG (AUDIT D-03, pdfkit hanya JPEG/PNG).
 * @param {Buffer} buffer
 * @returns {Promise<{ data: Buffer, mime: 'image/jpeg', size_bytes: number, storage_key: string }>}
 */
export async function processPhoto(buffer) {
  if (buffer.length > PHOTO_MAX_BYTES) throw uploadInvalid('Ukuran foto lebih dari 5 MB.');
  const type = await fileTypeFromBuffer(buffer);
  if (!type || !ACCEPTED.has(type.mime)) {
    throw uploadInvalid('Tipe berkas tidak didukung. Gunakan foto JPEG, PNG, atau WebP.');
  }
  let data;
  try {
    // sharp membuang metadata secara bawaan selama withMetadata/keepMetadata tidak dipanggil.
    data = await sharp(buffer, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toBuffer();
  } catch (err) {
    if (/pixel limit/i.test(err?.message)) throw uploadInvalid('Resolusi foto terlalu besar.');
    throw uploadInvalid('Foto rusak atau tidak dapat dibaca.');
  }
  return { data, mime: 'image/jpeg', size_bytes: data.length, storage_key: randomUUID() };
}

/** Proses semua berkas dulu: satu berkas gagal menolak seluruh permintaan (EC-15). */
export const processPhotos = (files = []) => Promise.all(files.map((f) => processPhoto(f.buffer)));

/**
 * Parser multipart `files[]` di memori. Hanya aktif untuk permintaan multipart; JSON dilewati.
 * Galat multer (berkas terlalu besar, terlalu banyak) diterjemahkan ke UPLOAD_INVALID.
 * @param {number} maxFiles
 */
export function multipartFiles(maxFiles) {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: PHOTO_MAX_BYTES, files: maxFiles, fields: 10, fieldSize: 200 * 1024 },
  }).array('files[]', maxFiles);

  return (req, res, next) => {
    // Batas total body multipart (AUDIT D-02); batas per berkas di atas tidak membatasi jumlahnya.
    if (
      req.is('multipart/form-data') &&
      Number(req.headers['content-length']) > MULTIPART_MAX_BYTES
    ) {
      // Buang sisa body tanpa menyimpannya lalu jawab; menjawab lebih dulu memutus koneksi
      // dan klien hanya melihat galat jaringan (pola yang sama dengan body-parser).
      const err = uploadInvalid('Total ukuran unggahan lebih dari 16 MB.');
      req.resume();
      return req.once('end', () => next(err));
    }
    upload(req, res, (err) => {
      if (!err) return next();
      if (err.code === 'LIMIT_FILE_SIZE')
        return next(uploadInvalid('Ukuran foto lebih dari 5 MB.'));
      if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        return next(uploadInvalid(`Maksimal ${maxFiles} foto.`));
      }
      next(uploadInvalid('Unggahan tidak valid.'));
    });
  };
}
