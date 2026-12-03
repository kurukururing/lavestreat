import { rateLimit } from 'express-rate-limit';
import { AppError } from '../lib/errors.js';

// SEC-04. Penyimpanan memori: cukup untuk satu instance free tier, hitungan hilang saat restart
// (keterbatasan tercatat di TECH_STACK 5). Butuh `trust proxy` agar req.ip adalah IP pengunjung.

export const RATE_LIMIT_MESSAGE = 'Terlalu banyak percobaan, coba lagi beberapa menit lagi.';
const MINUTE = 60 * 1000;

const limiter = (options) =>
  rateLimit({
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res, next) => next(new AppError(429, 'RATE_LIMITED', RATE_LIMIT_MESSAGE)),
    ...options,
  });

/**
 * Limiter dibuat per `createApp` supaya tiap instance (dan tiap berkas tes) punya hitungan sendiri.
 */
export function createLimiters() {
  return {
    // "Rate limit umum" PUB-01: angka tidak diatur PRD, dibuat longgar agar hanya menahan banjir.
    general: limiter({ windowMs: MINUTE, limit: 120 }),
    // PUB-02: 5 per jam dan 20 per hari per IP.
    createOrderHourly: limiter({ windowMs: 60 * MINUTE, limit: 5 }),
    createOrderDaily: limiter({ windowMs: 24 * 60 * MINUTE, limit: 20 }),
    // PUB-03 s.d. PUB-05: 20 per menit per IP.
    track: limiter({ windowMs: MINUTE, limit: 20 }),
    // ADM-01: 5 gagal per 15 menit per IP dan per username.
    loginByIp: limiter({ windowMs: 15 * MINUTE, limit: 5, skipSuccessfulRequests: true }),
    loginByUsername: limiter({
      windowMs: 15 * MINUTE,
      limit: 5,
      skipSuccessfulRequests: true,
      keyGenerator: (req) =>
        `u:${String(req.body?.username ?? '')
          .trim()
          .toLowerCase()}`,
    }),
    trackGuard: createTrackGuard(),
  };
}

/**
 * SEC-04: lebih dari 15 percobaan ID tidak ditemukan dalam 10 menit memblokir IP 15 menit.
 * `middleware` menolak IP yang diblokir, `miss(req)` dipanggil handler saat kode tidak ditemukan.
 */
export function createTrackGuard({
  maxMisses = 15,
  windowMs = 10 * MINUTE,
  blockMs = 15 * MINUTE,
} = {}) {
  const state = new Map(); // ip -> { misses: number[], blockedUntil: number }

  const middleware = (req, res, next) => {
    const entry = state.get(req.ip);
    if (entry && entry.blockedUntil > Date.now()) {
      return next(new AppError(429, 'RATE_LIMITED', RATE_LIMIT_MESSAGE));
    }
    next();
  };

  const miss = (req) => {
    const now = Date.now();
    const entry = state.get(req.ip) ?? { misses: [], blockedUntil: 0 };
    entry.misses = entry.misses.filter((t) => t > now - windowMs);
    entry.misses.push(now);
    if (entry.misses.length > maxMisses) {
      entry.blockedUntil = now + blockMs;
      entry.misses = [];
    }
    state.set(req.ip, entry);
    // Bersihkan entri kedaluwarsa sesekali agar Map tidak tumbuh tanpa batas.
    if (state.size > 10_000) {
      for (const [ip, e] of state) {
        if (e.blockedUntil < now && !e.misses.some((t) => t > now - windowMs)) state.delete(ip);
      }
    }
  };

  return { middleware, miss };
}
