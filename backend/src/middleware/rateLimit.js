import { randomInt } from 'node:crypto';
import { rateLimit } from 'express-rate-limit';
import { AppError } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';

// SEC-04. Hitungan disimpan di tabel `rate_limits` karena di Vercel tiap instance fungsi punya
// memori sendiri dan bisa mati kapan saja. Butuh `trust proxy` agar req.ip adalah IP pengunjung.

export const RATE_LIMIT_MESSAGE = 'Terlalu banyak percobaan, coba lagi beberapa menit lagi.';
const MINUTE = 60 * 1000;

/**
 * Tambah satu hitungan di jendela tetap: jendela yang sudah lewat dimulai ulang dari 1.
 * @returns {Promise<{ hits: number, reset_at: Date }>}
 */
async function hit(key, windowMs) {
  const [row] = await prisma.$queryRaw`
    INSERT INTO rate_limits (key, hits, reset_at)
    VALUES (${key}, 1, now() + ${windowMs}::int * interval '1 millisecond')
    ON CONFLICT (key) DO UPDATE SET
      hits = CASE WHEN rate_limits.reset_at <= now() THEN 1 ELSE rate_limits.hits + 1 END,
      reset_at = CASE WHEN rate_limits.reset_at <= now() THEN EXCLUDED.reset_at
                      ELSE rate_limits.reset_at END
    RETURNING hits, reset_at`;
  // Sesekali buang baris kedaluwarsa agar tabel tidak tumbuh tanpa batas.
  if (randomInt(200) === 0) {
    await prisma.$executeRaw`DELETE FROM rate_limits WHERE reset_at < now() - interval '1 day'`;
  }
  return row;
}

/** Store express-rate-limit di Postgres, satu per limiter (prefix membedakan kuncinya). */
class PgStore {
  localKeys = false;
  constructor(prefix) {
    this.prefix = prefix;
  }
  init(options) {
    this.windowMs = options.windowMs;
  }
  async increment(key) {
    const row = await hit(this.prefix + key, this.windowMs);
    return { totalHits: row.hits, resetTime: row.reset_at };
  }
  async decrement(key) {
    await prisma.$executeRaw`
      UPDATE rate_limits SET hits = greatest(hits - 1, 0)
      WHERE key = ${this.prefix + key} AND reset_at > now()`;
  }
  async resetKey(key) {
    await prisma.$executeRaw`DELETE FROM rate_limits WHERE key = ${this.prefix + key}`;
  }
}

/**
 * Prefix membedakan kunci tiap limiter. Produksi memakai prefix tetap agar semua instance berbagi
 * hitungan; tes memberi prefix acak per app supaya hitungan tidak bocor antar berkas tes.
 * @param {{ prefix?: string }} [options]
 */
export function createLimiters({ prefix = 'rl' } = {}) {
  const limiter = (name, options) =>
    rateLimit({
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      // Database tidak terjangkau: biarkan permintaan lewat daripada menolak semua pengunjung.
      passOnStoreError: true,
      store: new PgStore(`${prefix}:${name}:`),
      handler: (req, res, next) => next(new AppError(429, 'RATE_LIMITED', RATE_LIMIT_MESSAGE)),
      ...options,
    });
  return {
    // "Rate limit umum" PUB-01: angka tidak diatur PRD, dibuat longgar agar hanya menahan banjir.
    general: limiter('general', { windowMs: MINUTE, limit: 120 }),
    // PUB-02: 5 per jam dan 20 per hari per IP.
    createOrderHourly: limiter('createOrderHourly', { windowMs: 60 * MINUTE, limit: 5 }),
    createOrderDaily: limiter('createOrderDaily', { windowMs: 24 * 60 * MINUTE, limit: 20 }),
    // PUB-03 s.d. PUB-05: 20 per menit per IP.
    track: limiter('track', { windowMs: MINUTE, limit: 20 }),
    // ADM-01: 5 gagal per 15 menit per IP dan per username.
    loginByIp: limiter('loginByIp', {
      windowMs: 15 * MINUTE,
      limit: 5,
      skipSuccessfulRequests: true,
    }),
    loginByUsername: limiter('loginByUsername', {
      windowMs: 15 * MINUTE,
      limit: 5,
      skipSuccessfulRequests: true,
      keyGenerator: (req) =>
        `u:${String(req.body?.username ?? '')
          .trim()
          .toLowerCase()}`,
    }),
    trackGuard: createTrackGuard({ prefix: `${prefix}:trackGuard:` }),
  };
}

/**
 * SEC-04: lebih dari 15 percobaan ID tidak ditemukan dalam 10 menit memblokir IP 15 menit.
 * `middleware` menolak IP yang diblokir, `miss(req)` dipanggil handler saat kode tidak ditemukan.
 * Jendela 10 menit bersifat tetap (bukan bergeser) karena memakai tabel `rate_limits`.
 */
export function createTrackGuard({
  prefix = 'rl:trackGuard:',
  maxMisses = 15,
  windowMs = 10 * MINUTE,
  blockMs = 15 * MINUTE,
} = {}) {
  const blockKey = (req) => `${prefix}block:${req.ip}`;

  const middleware = async (req, res, next) => {
    try {
      const rows = await prisma.$queryRaw`
        SELECT 1 FROM rate_limits WHERE key = ${blockKey(req)} AND reset_at > now()`;
      if (rows.length) return next(new AppError(429, 'RATE_LIMITED', RATE_LIMIT_MESSAGE));
    } catch {
      // Sama dengan passOnStoreError: lacak tetap jalan bila database sedang bermasalah.
    }
    next();
  };

  const miss = async (req) => {
    const { hits } = await hit(`${prefix}miss:${req.ip}`, windowMs);
    if (hits > maxMisses) {
      await hit(blockKey(req), blockMs);
      await prisma.$executeRaw`DELETE FROM rate_limits WHERE key = ${`${prefix}miss:${req.ip}`}`;
    }
  };

  return { middleware, miss };
}
