// admin:create — buat satu akun pemilik dari ADMIN_USERNAME dan ADMIN_PASSWORD (EC-30, SEC-05).
import { prisma } from '../src/lib/prisma.js';
import { hashPassword } from '../src/modules/auth/password.js';
import { readCredentials } from './admin-credentials.js';

const { username, password } = readCredentials();
try {
  if ((await prisma.adminUser.count()) > 0) {
    console.error(
      'Akun admin sudah ada. Pakai `npm run admin:reset -w backend` untuk mengganti kata sandi.',
    );
    process.exitCode = 1;
  } else {
    await prisma.adminUser.create({
      data: { username, password_hash: await hashPassword(password) },
    });
    console.log(`Akun admin "${username}" dibuat.`);
  }
} finally {
  await prisma.$disconnect();
}
