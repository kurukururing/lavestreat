import { seedCatalog } from './seed-catalog.js';

/**
 * BR-11, AUDIT D-06, DATABASE 9.3: kosongkan tabel transaksi dari anak ke induk, lalu seed ulang,
 * dalam satu transaksi. `catalog_items` dan `admin_users` tidak dikosongkan.
 * @param {object} prisma
 * @returns {Promise<Record<string, number>>} jumlah baris terhapus per tabel
 */
export function purgeDummyData(prisma) {
  return prisma.$transaction(
    async (tx) => {
      const deleted = {
        photo_blobs: (await tx.photoBlob.deleteMany()).count,
        order_photos: (await tx.orderPhoto.deleteMany()).count,
        order_items: (await tx.orderItem.deleteMany()).count,
        order_status_history: (await tx.orderStatusHistory.deleteMany()).count,
        aftercare_messages: (await tx.aftercareMessage.deleteMany()).count,
        orders: (await tx.order.deleteMany()).count,
        customers: (await tx.customer.deleteMany()).count,
      };
      await seedCatalog(tx);
      return deleted;
    },
    { timeout: 60_000 }, // Neon bisa lambat saat baru bangun.
  );
}
