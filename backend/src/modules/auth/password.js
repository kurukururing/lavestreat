import argon2 from 'argon2';

// Terpisah dari service.js agar skrip admin:create dan admin:reset tidak butuh rahasia server.

/** SEC-05: hash kata sandi admin dengan argon2id. */
export const hashPassword = (password) => argon2.hash(password, { type: argon2.argon2id });

export const verifyPassword = (hash, password) => argon2.verify(hash, password);
