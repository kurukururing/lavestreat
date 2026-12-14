import { z } from 'zod';
import { ESTIMATE_MAX_DAYS, ESTIMATE_MIN_DAYS } from '../../config/constants.js';
import { postAi, selectPrimaryService } from '../../lib/aiClient.js';
import { AppError, fieldError, invalidTransition, notFound } from '../../lib/errors.js';
import { logger } from '../../lib/logger.js';
import { fromDbDate } from '../../lib/time.js';
import { prisma } from '../../lib/prisma.js';

const clampDays = (n) => Math.min(Math.max(n, ESTIMATE_MIN_DAYS), ESTIMATE_MAX_DAYS);

/**
 * Batas atas per layanan cepat (AUDIT D-04, PRD 14.1): EXPRESS ≤ 1, FASTTRACK ≤ 2, UNYELLOWING
 * menambah 2 hari pada batas atas, lalu 1–14. Nilai mentah AI tidak diubah oleh fungsi ini.
 * @param {number} rawDays
 * @param {string[]} codes kode katalog di pesanan
 */
export function applyCaps(rawDays, codes) {
  let cap = ESTIMATE_MAX_DAYS;
  if (codes.includes('EXPRESS')) cap = 1;
  else if (codes.includes('FASTTRACK')) cap = 2;
  if (codes.includes('UNYELLOWING') && cap < ESTIMATE_MAX_DAYS) cap += 2;
  return clampDays(Math.min(rawDays, cap));
}

/**
 * Bangun payload `POST /predict` untuk API Vercel dari item pesanan (tanpa PII, SEC-09).
 * @param {{ items: {catalog_code: string, item_type: string, qty: number, est_days_hint?: number | null}[],
 *   fulfillment: string, date: string, activeQueueCount?: number }} input
 */
export function buildFeatures({ items, fulfillment, date, activeQueueCount = 0 }) {
  const services = items.filter((i) => i.item_type === 'service');
  const addons = items.filter((i) => i.item_type === 'addon');
  const primary = selectPrimaryService(items);
  const totalPairs = services.reduce((sum, i) => sum + i.qty, 0);
  return {
    primary_catalog_code: primary.code,
    est_days_hint: clampDays(primary.hint),
    total_pairs: Math.min(Math.max(totalPairs, 1), 30),
    addon_count: Math.min(addons.length, 10),
    fulfillment,
    shoe_material: primary.material,
    dirt_level: 'sedang',
    active_queue_count: Math.min(Math.max(activeQueueCount, 0), 200),
    order_timestamp: date ?? null,
  };
}

const aiResponse = z.object({
  model_name: z.string().min(1).max(100),
  ai_estimate_days: z.number().optional(),
  estimated_days: z.number(),
});

/**
 * POST /predict ke API Vercel dengan batas waktu AI_TIMEOUT_MS (AC-04.4).
 * Gagal, timeout, atau nilai di luar 1–14 mengembalikan null.
 * @returns {Promise<{ days: number, model: string } | null>}
 */
export async function predictDuration(features) {
  const body = await postAi('/predict', features, aiResponse);
  if (!body) return null;
  const days = Math.round(body.ai_estimate_days ?? body.estimated_days);
  if (days < ESTIMATE_MIN_DAYS || days > ESTIMATE_MAX_DAYS) {
    logger.warn({ endpoint: '/predict', reason: 'di luar rentang' }, 'layanan AI gagal');
    return null;
  }
  return { days, model: body.model_name };
}

/**
 * Baseline saran (DATABASE 7.3): maksimum dari rata-rata durasi aktual per layanan pada pesanan
 * treatment yang sudah Selesai, dibulatkan ke atas. Layanan tanpa data memakai est_days_hint.
 * @param {string[]} serviceCodes
 */
export async function baselineDays(serviceCodes) {
  if (serviceCodes.length === 0) return null;
  const rows = await prisma.$queryRaw`
    SELECT i.catalog_code AS code,
           AVG(GREATEST(0, (o.done_at AT TIME ZONE 'Asia/Jakarta')::date
                         - (o.received_at AT TIME ZONE 'Asia/Jakarta')::date))::float AS avg
    FROM orders o
    JOIN order_items i ON i.order_id = o.id
    WHERE o.order_type = 'treatment'
      AND o.status IN ('done', 'completed')
      AND o.done_at IS NOT NULL AND o.received_at IS NOT NULL
      AND i.item_type = 'service'
      AND i.catalog_code = ANY(${serviceCodes})
    GROUP BY i.catalog_code`;
  const averages = new Map(rows.map((r) => [r.code, r.avg]));
  const hints = await prisma.catalogItem.findMany({
    where: { code: { in: serviceCodes } },
    select: { code: true, est_days_hint: true },
  });
  const values = hints
    .map((h) => averages.get(h.code) ?? h.est_days_hint)
    .filter((v) => v !== null && v !== undefined);
  return values.length ? clampDays(Math.ceil(Math.max(...values))) : null;
}

/** 503 AI_UNAVAILABLE dengan saran baseline di luar objek galat (API ADM-10). */
export function aiUnavailable(baseline) {
  const err = new AppError(
    503,
    'AI_UNAVAILABLE',
    'Estimasi otomatis tidak tersedia, isi manual',
    [],
  );
  err.extra = { fallback: { baseline_days: baseline } };
  return err;
}

/**
 * Hitung estimasi untuk sekumpulan item. Tidak menyimpan apa pun.
 * @returns {Promise<{ ai_estimate_days: number, suggested_days: number, model: string }>}
 */
export async function estimateItems({ items, fulfillment, date }) {
  const serviceCodes = items.filter((i) => i.item_type === 'service').map((i) => i.catalog_code);
  const activeQueueCount = await prisma.order.count({
    where: { status: { in: ['received', 'processing'] } },
  });
  const features = buildFeatures({ items, fulfillment, date, activeQueueCount });
  const result = await predictDuration(features);
  if (!result) throw aiUnavailable(await baselineDays(serviceCodes));
  return {
    ai_estimate_days: result.days,
    suggested_days: applyCaps(
      result.days,
      items.map((i) => i.catalog_code),
    ),
    model: result.model,
  };
}

/**
 * ADM-10: hitung estimasi pesanan tersimpan, simpan nilai mentah ke ai_estimate_days (AC-04.2).
 * estimated_days tidak diubah. Hanya treatment berstatus pending_confirmation atau received.
 */
export async function estimateOrder(id) {
  const order = await prisma.order.findUnique({
    where: { id },
    select: {
      status: true,
      order_type: true,
      fulfillment: true,
      scheduled_date: true,
      items: { select: { catalog_code: true, item_type: true, qty: true } },
    },
  });
  if (!order) throw notFound();
  if (order.order_type !== 'treatment') {
    throw fieldError('order_type', 'Estimasi hanya untuk pesanan cuci.');
  }
  if (order.status !== 'pending_confirmation' && order.status !== 'received') {
    throw invalidTransition('Estimasi hanya bisa dihitung sebelum pesanan diproses.');
  }
  const result = await estimateItems({
    items: order.items,
    fulfillment: order.fulfillment,
    date: fromDbDate(order.scheduled_date),
  });
  const saved = await prisma.order.update({
    where: { id },
    data: { ai_estimate_days: result.ai_estimate_days },
    select: { updated_at: true },
  });
  return { ...result, updated_at: saved.updated_at.toISOString() };
}
