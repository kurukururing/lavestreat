import { env } from '../config/env.js';
import { logger } from './logger.js';

/**
 * Kirim POST JSON ke ai-service (FastAPI, PRD 13.4) dengan `X-Internal-Key` dan batas waktu
 * `AI_TIMEOUT_MS`. Mengembalikan hasil parse JSON yang tervalidasi oleh `schema`, atau `null` bila gagal.
 * @template T
 * @param {string} pathname
 * @param {unknown} payload
 * @param {import('zod').ZodType<T>} schema
 * @returns {Promise<T | null>}
 */
export async function postAi(pathname, payload, schema) {
  try {
    const res = await fetch(new URL(pathname, env.AI_SERVICE_URL), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Internal-Key': env.AI_INTERNAL_KEY },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(env.AI_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    return schema.parse(await res.json());
  } catch (err) {
    logger.warn(
      {
        endpoint: pathname,
        reason: err?.name === 'TimeoutError' ? 'timeout' : String(err?.message),
      },
      'layanan AI gagal',
    );
    return null;
  }
}
