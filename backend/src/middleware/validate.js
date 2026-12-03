import { z } from 'zod';
import { validationError } from '../lib/errors.js';

// Pesan bawaan Zod berbahasa Indonesia untuk aturan yang tidak punya pesan khusus (NFR-07).
z.config(z.locales.id());

/** `['items', 0, 'qty']` menjadi `items[0].qty` (API 1.2: path penuh). */
export const formatPath = (path) =>
  path.reduce(
    (acc, key) => (typeof key === 'number' ? `${acc}[${key}]` : acc ? `${acc}.${key}` : key),
    '',
  );

/** Galat Zod menjadi AppError 422, satu pesan per field. */
export function zodToAppError(error) {
  const seen = new Map();
  for (const issue of error.issues) {
    // Field yang tidak boleh dikirim (mis. status atau total pada PATCH) dilaporkan per nama.
    if (issue.code === 'unrecognized_keys') {
      for (const key of issue.keys) {
        const field = formatPath([...issue.path, key]);
        seen.set(field, { field, message: 'Field ini tidak dapat dikirim.' });
      }
      continue;
    }
    const field = formatPath(issue.path) || 'body';
    if (!seen.has(field)) seen.set(field, { field, message: issue.message });
  }
  return validationError(...seen.values());
}

/** Parse dengan skema, lempar AppError 422 bila gagal. */
export function parseOrThrow(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) throw zodToAppError(result.error);
  return result.data;
}

/**
 * Validasi `body`, `query`, `params`. Hasil yang sudah di-parse disimpan di `req.valid`
 * karena `req.query` di Express 5 hanya getter.
 * @param {{ body?: z.ZodType, query?: z.ZodType, params?: z.ZodType }} schemas
 */
export const validate = (schemas) => (req, res, next) => {
  try {
    req.valid = {};
    for (const [part, schema] of Object.entries(schemas)) {
      req.valid[part] = parseOrThrow(schema, req[part] ?? {});
    }
    next();
  } catch (err) {
    next(err);
  }
};
