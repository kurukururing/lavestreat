import { z } from 'zod';
import { ESTIMATE_MAX_DAYS, ESTIMATE_MIN_DAYS } from '../../config/constants.js';
import { env } from '../../config/env.js';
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
 * Fitur PRD 13.4 dari item pesanan (layanan, add-on, metode, tanggal, jumlah pasang).
 * @param {{ items: {catalog_code: string, item_type: string, qty: number}[],
 *   fulfillment: string, date: string }} input
 */
export function buildFeatures({ items, fulfillment, date }) {
  const services = items.filter((i) => i.item_type === 'service');
  return {
    services: services.map((i) => i.catalog_code),
    addons: items.filter((i) => i.item_type === 'addon').map((i) => i.catalog_code),
    fulfillment,
    order_date: date,
    pairs: services.reduce((sum, i) => sum + i.qty, 0),
  };
}

const aiResponse = z.object({
  estimated_days: z.number(),
  model: z.string().min(1).max(100),
});

/**
 * POST /predict/duration dengan X-Internal-Key dan batas waktu AI_TIMEOUT_MS (AC-04.4).
 * Gagal, timeout, atau nilai di luar 1–14 mengembalikan null.
 * @returns {Promise<{ days: number, model: string } | null>}
 */
export async function predictDuration(features) {
  try {
    const res = await fetch(new URL('/predict/duration', env.AI_SERVICE_URL), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Internal-Key': env.AI_INTERNAL_KEY },
      body: JSON.stringify(features),
      signal: AbortSignal.timeout(env.AI_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const body = aiResponse.parse(await res.json());
    const days = Math.round(body.estimated_days);
    if (days < ESTIMATE_MIN_DAYS || days > ESTIMATE_MAX_DAYS) throw new Error('di luar rentang');
    return { days, model: body.model };
  } catch (err) {
    logger.warn(
      { reason: err?.name === 'TimeoutError' ? 'timeout' : String(err?.message) },
      'layanan AI gagal',
    );
    return null;
  }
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
  const features = buildFeatures({ items, fulfillment, date });
  const result = await predictDuration(features);
  if (!result) throw aiUnavailable(await baselineDays(features.services));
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
