import { defineConfig } from 'vitest/config';
import { testEnv } from './tests/helpers/testEnv.js';

export default defineConfig({
  test: {
    // Diisi sebelum dotenv berjalan, dan dotenv tidak menimpa nilai yang sudah ada, sehingga
    // backend/.env (Neon) tidak pernah dipakai tes.
    env: testEnv,
    globalSetup: './tests/helpers/globalSetup.js',
    // Semua berkas memakai satu database: jalankan berurutan agar reset data tidak saling ganggu.
    fileParallelism: false,
  },
});
