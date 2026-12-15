// Entry Vercel Function: seluruh /api/* diteruskan ke sini (vercel.json). Front-end disajikan
// CDN Vercel dari frontend/dist, jadi distDir hanya dipakai saat menjalankan server.js lokal.
import { createApp } from '../backend/src/app.js';
import { env } from '../backend/src/config/env.js';

export default createApp({ distDir: env.FRONTEND_DIST_DIR, trustProxyHops: env.TRUST_PROXY_HOPS });
