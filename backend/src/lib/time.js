import { SLOTS } from '../config/constants.js';

// Asia/Jakarta tetap UTC+7 tanpa daylight saving, jadi offset tetap aman dan tidak butuh tzdata.
const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const shifted = (date) => new Date(date.getTime() + JAKARTA_OFFSET_MS).toISOString();

/** Tanggal kalender Asia/Jakarta `YYYY-MM-DD` dari sebuah instan. */
export const jakartaDate = (date = new Date()) => shifted(date).slice(0, 10);

/** Jam Asia/Jakarta `HH:MM`. */
export const jakartaTime = (date = new Date()) => shifted(date).slice(11, 16);

/** Tambah hari pada tanggal kalender `YYYY-MM-DD`. */
export const addDays = (ymd, days) =>
  new Date(Date.parse(`${ymd}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/** Selisih hari kalender `b - a` antara dua tanggal `YYYY-MM-DD`. */
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY_MS);

/** Kolom Postgres `date` dibaca Prisma sebagai `Date` UTC tengah malam. */
export const toDbDate = (ymd) => new Date(`${ymd}T00:00:00Z`);
export const fromDbDate = (date) => date.toISOString().slice(0, 10);

/** Hari Senin=0..Minggu=6 (singkatan respons dasbor). */
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * AC-01.4: tanggal tidak lampau, maks. `maxAdvanceDays` ke depan, slot hari ini yang jam
 * akhirnya sudah lewat ditolak.
 * @returns {{ field: string, message: string } | null} galat per field atau null bila valid
 */
export function checkSchedule(ymd, slotCode, maxAdvanceDays, now = new Date()) {
  const today = jakartaDate(now);
  if (ymd < today) return { field: 'scheduled_date', message: 'Tanggal tidak boleh di masa lalu.' };
  if (ymd > addDays(today, maxAdvanceDays)) {
    return {
      field: 'scheduled_date',
      message: `Tanggal paling jauh ${maxAdvanceDays} hari ke depan.`,
    };
  }
  const slot = SLOTS.find((s) => s.code === slotCode);
  if (ymd === today && slot && jakartaTime(now) >= slot.end) {
    return { field: 'scheduled_slot', message: 'Slot ini sudah lewat untuk hari ini.' };
  }
  return null;
}
