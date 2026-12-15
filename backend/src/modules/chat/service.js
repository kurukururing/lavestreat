import { CATALOG } from '@lavestreat/shared';
import { z } from 'zod';
import { MAX_ADVANCE_DAYS } from '../../config/constants.js';
import { postAi } from '../../lib/aiClient.js';
import { AppError } from '../../lib/errors.js';
import { normalizePhone } from '../../lib/phone.js';
import { addDays, checkSchedule, jakartaDate } from '../../lib/time.js';

const SERVICE_CODES = new Set(CATALOG.filter((c) => c.type === 'service').map((c) => c.code));
const ORDERABLE_CODES = new Set(
  CATALOG.filter((c) => c.type === 'service' || c.type === 'addon').map((c) => c.code),
);

const extractOrderResponseSchema = z.object({
  customer_name: z.string().nullish(),
  phone_number: z.string().nullish(),
  shoe_item: z.string().nullish(),
  shoe_material: z.string().nullish(),
  primary_catalog_code: z.string().nullish(),
  addon_names: z.array(z.string()).default([]),
  delivery_method: z.string().nullish(),
  target_date: z.string().nullish(),
  extra_notes: z.string().nullish(),
});

function inferQty(shoeItem, text) {
  const source = `${shoeItem ?? ''} ${text}`;
  const match = /(\d+)\s*(?:pasang|psg|pair|buah|x\b)/i.exec(source);
  if (!match) return 1;
  return Math.min(Math.max(Number(match[1]), 1), 10);
}

/** Layanan keluarga Deep dari bahan atau kata di chat; null bila tidak ada petunjuk. */
function deepVariant(mat, lower) {
  if (mat === 'suede' || mat === 'nubuck' || /\bsuede\b/.test(lower)) return 'SUEDE';
  if (mat === 'leather' || /\b(leather|kulit)\b/.test(lower)) return 'LEATHER';
  if (/\bboots?\b/.test(lower)) return 'BOOTS';
  if (/\b(white|putih)\b/.test(lower)) return 'WHITE';
  if (/\bdeep\b/.test(lower)) return 'DEEP';
  return null;
}

/** Kode layanan utama model (FAST/DEEP/EXPRESS/UNYELLOW) ke layanan katalog. */
function mapPrimaryCatalogCode(code, shoeMaterial, text) {
  if (!code) return null;
  const lower = text.toLowerCase();
  const mat = (shoeMaterial ?? '').toLowerCase();
  switch (code) {
    case 'FAST':
      if (/\b(kids|anak)\b/.test(lower)) return 'KIDS';
      if (/\bmedium\b/.test(lower)) return 'MEDIUM';
      return 'EASY';
    case 'DEEP':
      return deepVariant(mat, lower) ?? 'DEEP';
    case 'EXPRESS':
      return 'EXPRESS';
    case 'UNYELLOW':
      // Di katalog Unyellowing adalah add-on (ditambahkan di mapItems); layanan dasarnya ditebak
      // dari bahan. Tanpa petunjuk dibiarkan kosong agar `items` ditandai tidak yakin.
      return deepVariant(mat, lower);
    default:
      return null;
  }
}

function mapItems(data, text) {
  const qty = inferQty(data.shoe_item, text);
  const items = [];
  const seen = new Set();
  const pushItem = (catalogCode) => {
    if (!catalogCode || !ORDERABLE_CODES.has(catalogCode) || seen.has(catalogCode)) return;
    seen.add(catalogCode);
    items.push({ catalog_code: catalogCode, qty });
  };

  const primary = mapPrimaryCatalogCode(data.primary_catalog_code, data.shoe_material, text);
  pushItem(primary);
  if (data.primary_catalog_code === 'UNYELLOW') pushItem('UNYELLOWING');

  for (const addon of data.addon_names ?? []) {
    const lower = addon.toLowerCase();
    if (/unyellow|kuning/.test(lower)) pushItem('UNYELLOWING');
    if (/fast|kilat|cepat/.test(lower) && !seen.has('EXPRESS')) pushItem('FASTTRACK');
  }

  return items;
}

/**
 * EC-28: chat memuat beberapa pesanan. API ekstraksi hanya mengembalikan pesanan pertama tanpa
 * penanda, jadi Express menebak dari teks: lebih dari satu nomor WhatsApp berbeda, atau lebih dari
 * satu penyebutan "nama"/"atas nama".
 * shortcut: heuristik teks dan nomor harus tanpa spasi, ganti dengan penanda dari model bila API
 * tim Gen AI menyediakannya.
 * @param {string} text
 */
export function hasMultipleOrders(text) {
  const phones = new Set(
    (text.match(/(?:\+?62|0)8\d{7,12}\b/g) ?? []).map(normalizePhone).filter(Boolean),
  );
  const names = text.match(/\b(?:atas\s+nama|nama)\b\s*[:=]?\s*\S/gi) ?? [];
  return phones.size > 1 || names.length > 1;
}

function mapFulfillment(deliveryMethod) {
  if (deliveryMethod === 'pickup' || deliveryMethod === 'delivery') return 'pickup';
  if (deliveryMethod === 'drop_off') return 'dropoff';
  return null;
}

function mapArea(extraNotes, text) {
  const combined = `${extraNotes ?? ''} ${text}`.toLowerCase();
  if (/sidoarjo/.test(combined)) return 'sidoarjo';
  if (/surabaya/.test(combined)) return 'surabaya';
  return null;
}

function mapSlot(extraNotes, text) {
  const combined = `${extraNotes ?? ''} ${text}`.toLowerCase();
  if (/\bpagi\b/.test(combined)) return 'morning';
  if (/\bsiang\b/.test(combined)) return 'noon';
  if (/\bsore\b/.test(combined)) return 'evening';
  return null;
}

function mapDate(targetDate, today) {
  if (!targetDate || !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) return null;
  if (targetDate < today || targetDate > addDays(today, MAX_ADVANCE_DAYS)) return null;
  return targetDate;
}

function buildNotes(data) {
  const parts = [];
  if (data.extra_notes?.trim()) parts.push(data.extra_notes.trim());
  if (
    data.shoe_material &&
    !(data.extra_notes ?? '').toLowerCase().includes(data.shoe_material.toLowerCase())
  ) {
    parts.push(`Bahan: ${data.shoe_material}`);
  }
  const joined = parts.join(' · ').trim();
  return joined ? joined.slice(0, 500) : null;
}

/**
 * ADM-18: Ekstrak teks chat WhatsApp menjadi field form pesanan melalui ai-service (`POST /extract/order`).
 * @param {string} text
 */
export async function parseChatOrder(text) {
  const today = jakartaDate();
  const d = await postAi('/extract/order', { text }, extractOrderResponseSchema);
  if (!d) {
    throw new AppError(
      503,
      'AI_UNAVAILABLE',
      'Layanan AI tidak tersedia, isi form secara manual.',
      [],
    );
  }

  const items = mapItems(d, text);
  const fulfillment = mapFulfillment(d.delivery_method);
  const area = fulfillment === 'pickup' ? mapArea(d.extra_notes, text) : null;
  const scheduledDate = mapDate(d.target_date, today);
  let scheduledSlot = mapSlot(d.extra_notes, text);
  if (
    scheduledDate &&
    scheduledSlot &&
    checkSchedule(scheduledDate, scheduledSlot, MAX_ADVANCE_DAYS)?.field === 'scheduled_slot'
  ) {
    scheduledSlot = null;
  }

  const customerName = d.customer_name?.trim().slice(0, 80) || null;
  const customerPhone = d.phone_number ? normalizePhone(d.phone_number) : null;

  const checks = {
    'customer.name': Boolean(customerName),
    'customer.phone': Boolean(customerPhone),
    items: items.some((i) => SERVICE_CODES.has(i.catalog_code)),
    fulfillment: Boolean(fulfillment),
    ...(fulfillment === 'pickup' ? { area: Boolean(area) } : {}),
    scheduled_date: Boolean(scheduledDate),
    scheduled_slot: Boolean(scheduledSlot),
  };
  const uncertain = Object.keys(checks).filter((field) => !checks[field]);
  // Model tim Gen AI tidak memberi skor, jadi confidence biner: 1 = terisi dan lolos validasi
  // Express (katalog, format nomor, jadwal), 0 = tidak yakin (sama dengan uncertain_fields).
  const confidence = Object.fromEntries(
    Object.entries(checks).map(([field, ok]) => [field, ok ? 1 : 0]),
  );

  return {
    fields: {
      customer: { name: customerName, phone: customerPhone },
      items,
      fulfillment,
      area,
      scheduled_date: scheduledDate,
      scheduled_slot: scheduledSlot,
      customer_notes: buildNotes(d),
    },
    uncertain_fields: uncertain,
    confidence,
    ambiguous: hasMultipleOrders(text),
  };
}
