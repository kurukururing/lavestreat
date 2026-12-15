// Environment server e2e. Semua nilai dummy; database adalah container uji
// (backend/docker-compose.test.yml), bukan Neon, jadi data demo tidak tersentuh.
export const E2E_PORT = 3100;
export const E2E_ORIGIN = `http://localhost:${E2E_PORT}`;

export const ADMIN = { username: 'e2e-owner', password: 'e2e-dummy-password' };

const DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://lavestreat:lavestreat@localhost:54329/lavestreat_test';

export const E2E_ENV = {
  NODE_ENV: 'test',
  PORT: String(E2E_PORT),
  DATABASE_URL,
  DIRECT_URL: DATABASE_URL,
  SESSION_SECRET: 'e2e-session-secret-yang-panjangnya-cukup-32',
  IP_HASH_SALT: 'e2e-ip-hash-salt-16',
  APP_ORIGIN: E2E_ORIGIN,
  // Tiap tes memakai X-Forwarded-For sendiri (AGENTS 6.2), jadi batas 5 pesanan per jam per IP
  // tetap aktif tetapi tidak saling memakan kuota antar tes.
  TRUST_PROXY_HOPS: '1',
  // Port tertutup: layanan AI dianggap mati, jadi e2e menguji jalur cadangan AC-04.4 tanpa
  // bergantung pada API pihak ketiga.
  AI_SERVICE_URL: 'http://127.0.0.1:9',
  AI_INTERNAL_KEY: 'e2e-internal-key',
  AI_TIMEOUT_MS: '2000',
  ADMIN_USERNAME: ADMIN.username,
  ADMIN_PASSWORD: ADMIN.password,
};
