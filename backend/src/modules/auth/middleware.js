import { SESSION_COOKIE } from '../../config/constants.js';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';
import { verifySession } from './service.js';

/** AC-02.1: semua /api/admin/* selain login wajib sesi valid. */
export async function requireAdmin(req, res, next) {
  const admin = await verifySession(req.cookies?.[SESSION_COOKIE]);
  if (!admin)
    return next(new AppError(401, 'UNAUTHORIZED', 'Sesi berakhir. Silakan masuk kembali.'));
  req.admin = admin;
  next();
}

const MUTATING = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

function requestOrigin(req) {
  const origin = req.get('Origin');
  if (origin) return origin;
  try {
    return new URL(req.get('Referer') ?? '').origin;
  } catch {
    return null;
  }
}

/**
 * CSRF (ARCHITECTURE 4.10): metode ubah-data admin harus berasal dari APP_ORIGIN. Satu origin,
 * jadi permintaan sah dari front-end selalu lolos.
 */
export function originCheck(req, res, next) {
  if (!MUTATING.has(req.method) || requestOrigin(req) === env.APP_ORIGIN) return next();
  next(new AppError(403, 'FORBIDDEN', 'Permintaan ditolak.'));
}
