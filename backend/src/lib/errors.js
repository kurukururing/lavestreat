/**
 * Galat aplikasi dengan format seragam PRD 13.1.
 * @param {number} status HTTP status
 * @param {string} code kode galat PRD 13.1 (mis. NOT_FOUND)
 * @param {string} message pesan berbahasa Indonesia, tanpa detail internal
 * @param {{field: string, message: string}[]} [details]
 */
export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** 422 VALIDATION_ERROR dengan satu atau beberapa galat per field (path penuh, API 1.2). */
export const validationError = (...details) =>
  new AppError(422, 'VALIDATION_ERROR', 'Data yang dikirim belum valid.', details);

export const fieldError = (field, message) => validationError({ field, message });

export const notFound = (message = 'Data yang diminta tidak ditemukan.') =>
  new AppError(404, 'NOT_FOUND', message);

export const conflict = () =>
  new AppError(
    409,
    'CONFLICT',
    'Pesanan sudah diubah di tempat lain. Muat ulang halaman lalu coba lagi.',
  );

export const invalidTransition = (message) => new AppError(409, 'INVALID_TRANSITION', message);
