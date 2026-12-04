// Diimplementasikan setelah skema Prisma (W1-18). Kredensial dari ADMIN_USERNAME dan ADMIN_PASSWORD.
import 'dotenv/config';
import bcrypt from 'bcrypt';
import { prisma } from '../src/config/prisma.js';

async function main() {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;

  if (!username || !password) {
    console.error('ADMIN_USERNAME dan ADMIN_PASSWORD wajib diisi di backend/.env');
    process.exit(1);
  }

  if (password.length < 12) {
    console.error('ADMIN_PASSWORD minimal 12 karakter');
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const admin = await prisma.adminUser.upsert({
    where: { username },
    update: { password_hash: passwordHash },
    create: {
      username,
      password_hash: passwordHash,
    },
    select: {
      id: true,
      username: true,
    },
  });

  console.log('Admin berhasil dibuat/diperbarui:', admin);
}

main()
  .catch((err) => {
    console.error('Gagal menjalankan admin:create:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });