// admin:reset — ganti kata sandi akun ADMIN_USERNAME dengan ADMIN_PASSWORD (EC-30).
import { prisma } from '../src/lib/prisma.js';
import { hashPassword } from '../src/modules/auth/password.js';
import { readCredentials } from './admin-credentials.js';

const { username, password } = readCredentials();
try {
  const { count } = await prisma.adminUser.updateMany({
    where: { username },
    data: { password_hash: await hashPassword(password) },
  });
  if (count === 0) {
    console.error(`Akun "${username}" tidak ditemukan.`);
    process.exitCode = 1;
  } else {
    console.log(`Kata sandi "${username}" diganti. Sesi lama tetap berlaku sampai 12 jam.`);
  }
} finally {
  await prisma.$disconnect();
}
