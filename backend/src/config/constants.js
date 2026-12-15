// Konfigurasi bisnis yang bukan tabel (DATABASE.md 9.2). Semua angka diubah di sini saja.
export { MAX_ADVANCE_DAYS, SHIPPING, SLOTS } from '@lavestreat/shared';

/** Batas foto (AC-01.7, AC-03.1). Ukuran sebelum kompres. */
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const CUSTOMER_PHOTO_MAX = 3;
export const ADMIN_PHOTO_MAX_PER_KIND = 5;
/**
 * Batas body multipart. Vercel menolak body fungsi di atas 4,5 MB sebelum sampai ke Express,
 * jadi batasnya 4 MB; browser memampatkan tiap foto agar 3 foto muat (frontend lib/image.js).
 */
export const MULTIPART_MAX_BYTES = 4 * 1024 * 1024;

/** Sesi admin 12 jam (SEC-05). */
export const SESSION_COOKIE = 'ls_session';
export const SESSION_TTL_SECONDS = 12 * 60 * 60;

/** AC-04.4 dan PRD 14.1: estimasi dibatasi 1–14 hari. */
export const ESTIMATE_MIN_DAYS = 1;
export const ESTIMATE_MAX_DAYS = 14;

/** AC-07, ADM-16: maks. 5 draft after-care per pesanan. */
export const AFTERCARE_MAX_DRAFTS = 5;
