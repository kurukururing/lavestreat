import { env } from '../config/env.js';
import { logger } from './logger.js';

/**
 * Pemetaan kode layanan katalog LAVE STREAT -> kode model API Vercel (`FAST`, `DEEP`, `EXPRESS`),
 * `est_days_hint` default, dan `shoe_material`.
 */
export const SERVICE_MAP = {
  EASY: { code: 'FAST', hint: 2, material: 'canvas' },
  MEDIUM: { code: 'FAST', hint: 3, material: 'canvas' },
  KIDS: { code: 'FAST', hint: 2, material: 'canvas' },
  DEEP: { code: 'DEEP', hint: 3, material: 'canvas' },
  WHITE: { code: 'DEEP', hint: 3, material: 'canvas' },
  LEATHER: { code: 'DEEP', hint: 4, material: 'leather' },
  SUEDE: { code: 'DEEP', hint: 4, material: 'suede' },
  BOOTS: { code: 'DEEP', hint: 4, material: 'leather' },
  EXPRESS: { code: 'EXPRESS', hint: 1, material: 'canvas' },
};

/**
 * Pilih layanan dengan estimasi hint terlama sebagai `primary_catalog_code` untuk API AI.
 * Layanan yang belum ada di peta memakai fallback aman (`FAST`, `canvas`, hint 2).
 * @param {{ catalog_code: string, item_type: string, est_days_hint?: number | null }[]} items
 */
export function selectPrimaryService(items) {
  const services = items.filter((i) => i.item_type === 'service');
  if (services.length === 0) {
    return { catalogCode: null, code: 'FAST', hint: 2, material: 'canvas' };
  }
  const scored = services.map((item) => {
    const mapped = SERVICE_MAP[item.catalog_code] ?? {
      code: 'FAST',
      hint: 2,
      material: 'canvas',
    };
    const hint = item.est_days_hint ?? mapped.hint;
    return { catalogCode: item.catalog_code, code: mapped.code, hint, material: mapped.material };
  });
  return scored.reduce((best, cur) => (cur.hint > best.hint ? cur : best), scored[0]);
}

/**
 * Kirim POST JSON ke endpoint API AI (Vercel) dengan batas waktu `AI_TIMEOUT_MS`.
 * Mengembalikan hasil parse JSON yang tervalidasi oleh `schema`, atau `null` bila gagal.
 * @template T
 * @param {string} pathname
 * @param {unknown} payload
 * @param {import('zod').ZodType<T>} schema
 * @returns {Promise<T | null>}
 */
export async function postAi(pathname, payload, schema) {
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (env.AI_INTERNAL_KEY) headers['X-Internal-Key'] = env.AI_INTERNAL_KEY;
    const res = await fetch(new URL(pathname, env.AI_SERVICE_URL), {
      method: 'POST',
      headers,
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
