import { CATALOG } from './catalog.js';

/**
 * Upsert katalog berdasarkan `code` (NFR-08, idempotent). Dipakai seed dan purge (DATABASE 9.3).
 * `active` tidak disentuh saat update: item yang dinonaktifkan pemilik tetap nonaktif.
 * @param {object} tx
 */
export async function seedCatalog(tx) {
  for (const { code, ...fields } of CATALOG) {
    await tx.catalogItem.upsert({
      where: { code },
      create: { code, ...fields, active: true },
      update: fields,
    });
  }
  return CATALOG.length;
}
