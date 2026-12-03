// Hanya hal yang identik di front-end dan back-end: alfabet ID, enum status, slot,
// kode galat, skema Zod form (ARCHITECTURE Bagian 3). Tanpa logika bisnis, tanpa Prisma.
// Skema Zod ada di subpath `@lavestreat/shared/schemas` agar zod tidak ikut ke bundel front-end
// yang hanya membutuhkan konstanta.
export * from './constants/index.js';
export * from './constants/catalog.js';
