import { CATALOG } from '@lavestreat/shared';
import { prisma } from '../../lib/prisma.js';

const ORDER = new Map(CATALOG.map((c, i) => [c.code, i]));

/** Katalog untuk perhitungan harga. Termasuk yang nonaktif agar pricing bisa menolaknya. */
export const loadCatalog = (codes) =>
  prisma.catalogItem.findMany({
    where: codes ? { code: { in: codes } } : undefined,
    select: {
      code: true,
      type: true,
      name: true,
      price_idr: true,
      active: true,
      est_days_hint: true,
    },
  });

/** PUB-01: hanya item aktif, tanpa `est_days_hint`, `active`, atau timestamp. */
export async function listActiveCatalog() {
  const rows = await prisma.catalogItem.findMany({
    where: { active: true },
    select: { code: true, type: true, name: true, description: true, price_idr: true, unit: true },
  });
  // Urutan tampilan mengikuti katalog BR-01, bukan urutan baris di database.
  return rows.sort((a, b) => (ORDER.get(a.code) ?? 999) - (ORDER.get(b.code) ?? 999));
}
