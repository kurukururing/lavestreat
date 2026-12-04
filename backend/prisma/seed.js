// Seed idempotent (NFR-08): upsert berdasarkan `code`, aman dijalankan berulang.
import { prisma } from '../src/lib/prisma.js';
import { seedCatalog } from './seed-catalog.js';

try {
  const count = await prisma.$transaction((tx) => seedCatalog(tx));
  console.log(`Seed katalog selesai: ${count} item.`);
} finally {
  await prisma.$disconnect();
}
