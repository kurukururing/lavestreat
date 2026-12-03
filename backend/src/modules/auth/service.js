import { SignJWT, jwtVerify } from 'jose';
import { SESSION_TTL_SECONDS } from '../../config/constants.js';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { hashPassword, verifyPassword } from './password.js';

const key = new TextEncoder().encode(env.SESSION_SECRET);
const LOGIN_FAILED = 'Nama pengguna atau kata sandi salah.';

// Hash tiruan agar username yang tidak ada butuh waktu verifikasi yang sama (tidak membocorkan
// keberadaan akun lewat selisih waktu).
const dummyHash = hashPassword('dummy-password-untuk-waktu-konstan');

/**
 * Login admin. Pesan galat generik, tidak membedakan username dan kata sandi (ADM-01).
 * @returns {Promise<{ token: string, username: string }>}
 */
export async function login(username, password) {
  const user = await prisma.adminUser.findUnique({ where: { username } });
  const ok = await verifyPassword(user?.password_hash ?? (await dummyHash), password);
  if (!user || !ok) throw new AppError(401, 'UNAUTHORIZED', LOGIN_FAILED);
  await prisma.adminUser.update({ where: { id: user.id }, data: { last_login_at: new Date() } });
  const token = await new SignJWT({ username: user.username })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(key);
  return { token, username: user.username };
}

/** @returns {Promise<{ id: string, username: string } | null>} */
export async function verifySession(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ['HS256'] });
    return { id: payload.sub, username: payload.username };
  } catch {
    return null;
  }
}
