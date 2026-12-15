import { defineConfig } from '@playwright/test';

import { E2E_ENV, E2E_ORIGIN } from './frontend/tests/e2e/env.js';

// Dua viewport wajib (AGENTS 5): 360 px dan 1280 px.
// Uji berjalan terhadap Express yang menyajikan frontend/dist (satu origin, sama seperti produksi).
export default defineConfig({
  testDir: './frontend/tests/e2e',
  globalSetup: './frontend/tests/e2e/global-setup.js',
  // Satu database untuk semua tes: jalan berurutan agar antrean dan riwayat dapat diprediksi.
  workers: 1,
  timeout: 60_000,
  use: { baseURL: E2E_ORIGIN, trace: 'retain-on-failure' },
  projects: [
    { name: 'mobile-360', use: { viewport: { width: 360, height: 780 } } },
    { name: 'desktop-1280', use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: 'npm run build -w frontend && node backend/src/server.js',
    url: E2E_ORIGIN,
    env: E2E_ENV,
    // Jangan pernah memakai server yang sudah jalan: bisa saja terhubung ke Neon.
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
