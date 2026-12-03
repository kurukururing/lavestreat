import 'dotenv/config';

/** Kredensial dari environment (SEC-05): tidak ada kata sandi bawaan di kode atau repo. */
export function readCredentials() {
  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD ?? '';
  if (!username || password.length < 10) {
    console.error('Isi ADMIN_USERNAME dan ADMIN_PASSWORD (minimal 10 karakter) di environment.');
    process.exit(1);
  }
  return { username, password };
}
