// Database uji terpisah dari database demo (TECH_STACK 5). Bawaan: container
// docker-compose.test.yml. CI mengisi TEST_DATABASE_URL dari service Postgres.
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://lavestreat:lavestreat@localhost:54329/lavestreat_test';

export const testEnv = {
  NODE_ENV: 'test',
  DATABASE_URL: TEST_DATABASE_URL,
  DIRECT_URL: TEST_DATABASE_URL,
  SESSION_SECRET: 'test-session-secret-yang-panjangnya-cukup-32',
  IP_HASH_SALT: 'test-ip-hash-salt-16',
  APP_ORIGIN: 'http://localhost:5173',
  AI_SERVICE_URL: 'http://ai.test',
  AI_INTERNAL_KEY: 'test-internal-key',
  AI_TIMEOUT_MS: '200',
};
