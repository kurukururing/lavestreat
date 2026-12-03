// Seed idempotent (NFR-08): upsert berdasarkan `code`, aman dijalankan berulang.
// Pesanan dummy untuk dasbor menyusul di W2-28 dari dataset W1-22.
import { prisma } from '../src/lib/prisma.js';
import { seedCatalog } from './seed-catalog.js';

try {
  const count = await prisma.$transaction((tx) => seedCatalog(tx));
  console.log(`Seed katalog selesai: ${count} item.`);
} finally {
  await prisma.$disconnect();
}
