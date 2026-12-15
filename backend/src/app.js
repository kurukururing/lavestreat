import path from 'node:path';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { AppError } from './lib/errors.js';
import { httpLogger } from './lib/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createLimiters } from './middleware/rateLimit.js';
import { spaFallback } from './middleware/spaFallback.js';
import { adminRouter } from './modules/admin/routes.js';
import { publicRouter } from './modules/orders/publicRoutes.js';

/**
 * @param {{ distDir: string, trustProxyHops: number, rateLimitPrefix?: string }} options
 */
export function createApp({ distDir, trustProxyHops, rateLimitPrefix }) {
  const app = express();
  // Tanpa ini req.ip selalu IP proxy Vercel, rate limit dan hash IP jadi salah.
  app.set('trust proxy', trustProxyHops);
  app.disable('x-powered-by');
  // requestId (X-Request-Id) dan log tanpa PII (NFR-09).
  app.use(httpLogger);
  app.use(
    helmet({
      contentSecurityPolicy: {
        // Bawaan helmet ('self', CORP same-origin) cocok untuk build Vite satu origin. blob:
        // dibutuhkan pratinjau foto sebelum unggah dan foto admin yang dimuat sebagai blob.
        directives: { 'img-src': ["'self'", 'data:', 'blob:'] },
      },
    }),
  );
  // gzip untuk HTML, CSS, JS, dan JSON: bundel 298 KB menjadi ±90 KB (performa ponsel, NFR).
  app.use(compression());
  // Batas bawaan 100 kb cukup untuk JSON. Batas multipart (D-02) dipasang di parser rute foto
  // saja, supaya endpoint publik tidak mengurai JSON raksasa.
  app.use(express.json());
  app.use(cookieParser());

  // Hitungan ada di database, dibagi semua instance fungsi Vercel dengan prefix yang sama.
  const limiters = createLimiters({ prefix: rateLimitPrefix });
  app.use('/api/public', publicRouter(limiters));
  app.use('/api/admin', adminRouter(limiters));

  app.use('/api', (req, res, next) =>
    next(new AppError(404, 'NOT_FOUND', 'Data yang diminta tidak ditemukan.')),
  );

  app.use(
    express.static(distDir, {
      index: false,
      setHeaders(res, filePath) {
        // Aset Vite ber-hash aman di-cache lama.
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.set('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    }),
  );
  app.use(spaFallback(distDir));
  app.use(errorHandler);
  return app;
}
