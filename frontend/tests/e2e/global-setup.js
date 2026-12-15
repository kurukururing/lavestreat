import { execSync } from 'node:child_process';
import path from 'node:path';

import { E2E_ENV } from './env.js';

const backend = path.resolve(import.meta.dirname, '../../../backend');
const run = (cmd) =>
  execSync(cmd, { cwd: backend, env: { ...process.env, ...E2E_ENV }, stdio: 'pipe' });

/** Migrasi, seed katalog, kosongkan pesanan sisa run sebelumnya, dan siapkan akun pemilik. */
export default function globalSetup() {
  // Setup ini mengosongkan pesanan dan membuat akun dengan kata sandi publik: hanya untuk DB lokal.
  const host = new URL(E2E_ENV.DATABASE_URL).hostname;
  if (!['localhost', '127.0.0.1', '[::1]'].includes(host)) {
    throw new Error(`Database e2e harus lokal (localhost), bukan ${host}.`);
  }
  try {
    run('npx prisma migrate deploy');
    run('node scripts/purge-dummy-data.js');
  } catch (err) {
    throw new Error(
      'Database e2e tidak siap. Jalankan: docker compose -f backend/docker-compose.test.yml up -d\n' +
        String(err.stderr ?? err.message),
      { cause: err },
    );
  }
  run(`node "${path.join(import.meta.dirname, 'upsert-admin.js')}"`);
}
