import { execSync } from 'node:child_process';
import path from 'node:path';
import { testEnv } from './testEnv.js';

/** Migrasi dan seed katalog ke database uji sekali sebelum semua tes. */
export default function setup() {
  const cwd = path.resolve(import.meta.dirname, '../..');
  const run = (cmd) => execSync(cmd, { env: { ...process.env, ...testEnv }, stdio: 'pipe', cwd });
  try {
    run('npx prisma migrate deploy');
    run('node prisma/seed.js');
  } catch (err) {
    throw new Error(
      'Database uji tidak siap. Jalankan: docker compose -f backend/docker-compose.test.yml up -d\n' +
        String(err.stderr ?? err.message),
      { cause: err },
    );
  }
}
