import 'dotenv/config';
import path from 'node:path';
import { z } from 'zod';

const backendRoot = path.resolve(import.meta.dirname, '../..');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  APP_ORIGIN: z.url().default('http://localhost:5173'),
  FRONTEND_DIST_DIR: z.string().min(1).default('../frontend/dist'),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
  DATABASE_URL: z.string().min(1),
  // Penanda tangan token sesi admin (jose HS256): minimal 32 karakter agar kunci cukup kuat.
  SESSION_SECRET: z.string().min(32),
  IP_HASH_SALT: z.string().min(16),
  AI_SERVICE_URL: z.url().default('https://api-estimasi-cuci-sepatu-lava-stree.vercel.app'),
  AI_INTERNAL_KEY: z.string().default(''),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  // Nama variabel saja, tanpa nilai, agar rahasia tidak masuk log.
  const names = parsed.error.issues.map((i) => i.path.join('.')).join(', ');
  throw new Error(`Environment tidak valid: ${names}`);
}

// Tanpa ini semua pengunjung di Render terlihat ber-IP proxy yang sama: rate limit dan blokir
// lacak menjadi global (satu orang bisa memblokir semua). Gagal saat start, bukan diam-diam.
if (parsed.data.NODE_ENV === 'production' && parsed.data.TRUST_PROXY_HOPS === 0) {
  throw new Error('Environment tidak valid: TRUST_PROXY_HOPS wajib >= 1 di produksi (Render: 1).');
}

export const env = {
  ...parsed.data,
  // Dibandingkan persis dengan header Origin, jadi buang garis miring atau path di belakang.
  APP_ORIGIN: new URL(parsed.data.APP_ORIGIN).origin,
  // Relatif terhadap backend/, bukan cwd, karena Render menjalankan dari root repo.
  FRONTEND_DIST_DIR: path.resolve(backendRoot, parsed.data.FRONTEND_DIST_DIR),
};
