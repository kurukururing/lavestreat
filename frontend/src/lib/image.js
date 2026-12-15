export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 1600;
/**
 * Batas tiap foto setelah dikompres. Server menerima total 4 MB per permintaan (batas body
 * Vercel), jadi 3 foto pembeli × 1,2 MB ditambah data form masih muat.
 */
export const PHOTO_UPLOAD_MAX_BYTES = 1.2 * 1024 * 1024;
const QUALITIES = [0.85, 0.75, 0.65, 0.5];

/**
 * Perkecil foto ke sisi terpanjang ≤ 1600 px sebelum diunggah (AGENTS 6.3). Hasil JPEG
 * ≤ PHOTO_UPLOAD_MAX_BYTES bila memungkinkan.
 * Server tetap memvalidasi magic bytes, membuang EXIF, dan menormalkan ulang (SEC-05).
 * Bila browser gagal membaca gambar, berkas asli dikirim apa adanya agar server yang menilai.
 * @param {File} file
 * @returns {Promise<File>}
 */
export async function shrinkPhoto(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file;
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  let blob;
  // Turunkan kualitas sampai muat; foto 1600 px biasanya sudah muat di percobaan pertama.
  for (const quality of QUALITIES) {
    blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!blob || blob.size <= PHOTO_UPLOAD_MAX_BYTES) break;
  }
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
}

/** Ukuran berkas "184 KB" / "1,2 MB". */
export function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB`;
}
