// Dijalankan global-setup dengan environment e2e (ADMIN_USERNAME, ADMIN_PASSWORD, DATABASE_URL).
// Upsert, bukan admin:create: database uji bisa sudah berisi akun lain dari tes backend, dan
// admin:create menolak bila ada akun apa pun.
import { prisma } from '../../../backend/src/lib/prisma.js';
import { hashPassword } from '../../../backend/src/modules/auth/password.js';

const username = process.env.ADMIN_USERNAME;
const password_hash = await hashPassword(process.env.ADMIN_PASSWORD);
try {
  await prisma.adminUser.upsert({
    where: { username },
    create: { username, password_hash },
    update: { password_hash },
  });
} finally {
  await prisma.$disconnect();
}
