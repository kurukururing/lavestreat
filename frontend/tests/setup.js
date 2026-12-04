import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { server } from '../src/mocks/server.js';
import { resetMockDb } from '../src/mocks/handlers.js';

// Halaman lazy + MSW kadang butuh > 1 detik (bawaan findBy/waitFor) saat semua berkas tes
// berjalan paralel; tanpa ini tes gagal acak.
configure({ asyncUtilTimeout: 5000 });

// Tes komponen memakai handler mock yang sama dengan mode dev (ARCHITECTURE Bagian 13).
beforeAll(() => server.listen());
afterEach(() => {
  // Vitest tanpa globals: Testing Library tidak membersihkan DOM otomatis.
  cleanup();
  server.resetHandlers();
  resetMockDb();
});
afterAll(() => server.close());
