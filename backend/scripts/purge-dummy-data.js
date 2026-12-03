// data:purge — hapus semua data dummy hasil input lalu seed ulang (BR-11, AUDIT D-06).
import { purgeDummyData } from '../prisma/purge.js';
import { prisma } from '../src/lib/prisma.js';

const host = (() => {
  try {
    return new URL(process.env.DATABASE_URL).host;
  } catch {
    return '(DATABASE_URL tidak valid)';
  }
})();

try {
  console.log(`Mengosongkan data transaksi di ${host} …`);
  const deleted = await purgeDummyData(prisma);
  for (const [table, count] of Object.entries(deleted)) console.log(`  ${table}: ${count}`);
  console.log('Selesai. Katalog di-seed ulang, akun admin tidak disentuh.');
} catch (err) {
  console.error('Purge gagal, tidak ada data yang berubah:', err.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
