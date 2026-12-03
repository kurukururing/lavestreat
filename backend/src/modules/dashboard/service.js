import { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.js';
import { WEEKDAYS } from '../../lib/time.js';

// Rumus: DATABASE 7.2 dan ARCHITECTURE 4.9. Semua query berparameter (tanpa penyambungan string).

const num = (v) => (v === null || v === undefined ? null : Number(v));
const round2 = (v) => (v === null ? null : Math.round(v * 100) / 100);

/**
 * Himpunan pesanan yang dihitung: status received..completed, received_at (WIB) dalam periode.
 * Filter layanan (AC-05.10): pesanan treatment yang memuat layanan itu, dihitung utuh.
 */
const baseSet = (from, to, service) => Prisma.sql`
  SELECT o.* FROM orders o
  WHERE o.status IN ('received', 'processing', 'done', 'completed')
    AND (o.received_at AT TIME ZONE 'Asia/Jakarta')::date BETWEEN ${from}::date AND ${to}::date
    AND (${service}::text IS NULL OR (
      o.order_type = 'treatment'
      AND EXISTS (SELECT 1 FROM order_items s WHERE s.order_id = o.id AND s.catalog_code = ${service})
    ))`;

/**
 * ADM-21.
 * @param {{ from: string, to: string, service?: string }} query
 */
export async function getDashboard({ from, to, service = null }) {
  const base = baseSet(from, to, service);

  const [totals] = await prisma.$queryRaw`
    WITH base AS (${base})
    SELECT COUNT(*)::int AS orders,
           COALESCE(SUM(total_idr), 0)::bigint AS revenue,
           COUNT(*) FILTER (WHERE status = 'received')::int AS received,
           COUNT(*) FILTER (WHERE status = 'processing')::int AS processing,
           COUNT(*) FILTER (WHERE status = 'done')::int AS done,
           COUNT(*) FILTER (WHERE status = 'completed')::int AS completed,
           COUNT(*) FILTER (WHERE fulfillment = 'pickup')::int AS pickup,
           COUNT(*) FILTER (WHERE fulfillment = 'dropoff')::int AS dropoff
    FROM base`;

  // BR-12: kontribusi per layanan dari baris item, tanpa ongkir.
  const top = await prisma.$queryRaw`
    WITH base AS (${base})
    SELECT i.catalog_code AS code, c.name AS name,
           SUM(i.qty)::int AS pairs, SUM(i.line_total)::bigint AS revenue
    FROM base b
    JOIN order_items i ON i.order_id = b.id
    JOIN catalog_items c ON c.code = i.catalog_code
    WHERE i.item_type = 'service'
      AND (${service}::text IS NULL OR i.catalog_code = ${service})
    GROUP BY i.catalog_code, c.name
    ORDER BY pairs DESC, code ASC`;

  // AC-05.5, AC-05.11: created_at (WIB) dari himpunan yang sama; produk saja dikecualikan.
  const weekday = await prisma.$queryRaw`
    WITH base AS (${base})
    SELECT EXTRACT(ISODOW FROM created_at AT TIME ZONE 'Asia/Jakarta')::int AS dow, COUNT(*)::int AS n
    FROM base WHERE order_type = 'treatment' GROUP BY dow`;
  const hourly = await prisma.$queryRaw`
    WITH base AS (${base})
    SELECT EXTRACT(HOUR FROM created_at AT TIME ZONE 'Asia/Jakarta')::int AS hour, COUNT(*)::int AS n
    FROM base WHERE order_type = 'treatment' GROUP BY hour`;

  // BR-13: hanya treatment yang punya done_at.
  const [duration] = await prisma.$queryRaw`
    WITH base AS (${base})
    SELECT AVG(GREATEST(0, (done_at AT TIME ZONE 'Asia/Jakarta')::date
                         - (received_at AT TIME ZONE 'Asia/Jakarta')::date))::float AS actual,
           AVG(estimated_days)::float AS estimated,
           AVG(ai_estimate_days)::float AS ai
    FROM base WHERE order_type = 'treatment' AND done_at IS NOT NULL`;

  const byDow = new Map(weekday.map((r) => [r.dow, r.n]));
  const byHour = new Map(hourly.map((r) => [r.hour, r.n]));
  const orders = totals.orders;
  return {
    period: { from, to },
    has_data: orders > 0,
    totals: {
      orders,
      revenue_idr: num(totals.revenue),
      by_status: {
        received: totals.received,
        processing: totals.processing,
        done: totals.done,
        completed: totals.completed,
      },
    },
    top_services: top.map((r) => ({
      code: r.code,
      name: r.name,
      pairs: r.pairs,
      revenue_idr: num(r.revenue),
    })),
    fulfillment_share: {
      pickup: orders ? totals.pickup / orders : 0,
      dropoff: orders ? totals.dropoff / orders : 0,
    },
    busiest: {
      by_weekday: WEEKDAYS.map((day, i) => ({ day, orders: byDow.get(i + 1) ?? 0 })),
      by_hour: Array.from({ length: 24 }, (_, hour) => ({ hour, orders: byHour.get(hour) ?? 0 })),
    },
    duration: {
      avg_actual_days: round2(duration.actual),
      avg_estimated_days: round2(duration.estimated),
      avg_ai_estimated_days: round2(duration.ai),
    },
  };
}
