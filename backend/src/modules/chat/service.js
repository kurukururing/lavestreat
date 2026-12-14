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

const extractChatResponseSchema = z.object({
  model: z.string().optional(),
  latency_sec: z.number().optional(),
  data: z.object({
    customer_name: z.string().nullish(),
    phone_number: z.string().nullish(),
    shoe_item: z.string().nullish(),
    shoe_material: z.string().nullish(),
    primary_catalog_code: z.string().nullish(),
    addon_names: z.array(z.string()).default([]),
    delivery_method: z.string().nullish(),
    target_date: z.string().nullish(),
    extra_notes: z.string().nullish(),
  }),
});

function inferQty(shoeItem, text) {
  const source = `${shoeItem ?? ''} ${text}`;
  const match = /(\d+)\s*(?:pasang|psg|pair|buah|x\b)/i.exec(source);
  if (!match) return 1;
  return Math.min(Math.max(Number(match[1]), 1), 10);
}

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
      if (mat === 'suede' || mat === 'nubuck' || /\bsuede\b/.test(lower)) return 'SUEDE';
      if (mat === 'leather' || /\b(leather|kulit)\b/.test(lower)) return 'LEATHER';
      if (/\bboots?\b/.test(lower)) return 'BOOTS';
      if (/\b(white|putih)\b/.test(lower)) return 'WHITE';
      return 'DEEP';
    case 'EXPRESS':
      return 'EXPRESS';
    case 'UNYELLOW':
      return 'UNYELLOWING';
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

  for (const addon of data.addon_names ?? []) {
    const lower = addon.toLowerCase();
    if (/unyellow|kuning/.test(lower)) pushItem('UNYELLOWING');
    if (/fast|kilat|cepat/.test(lower) && !seen.has('EXPRESS')) pushItem('FASTTRACK');
  }

  const ambiguous = Boolean(
    data.primary_catalog_code &&
    !primary &&
    ['REPAINT', 'REGLUE'].includes(data.primary_catalog_code),
  );
  return { items, ambiguous };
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
 * ADM-18: Ekstrak teks chat WhatsApp menjadi field form pesanan melalui API Vercel (`POST /extract-chat`).
 * @param {string} text
 */
export async function parseChatOrder(text) {
  const today = jakartaDate();
  const res = await postAi(
    '/extract-chat',
    { chat_text: text, reference_date: today },
    extractChatResponseSchema,
  );
  if (!res) {
    throw new AppError(
      503,
      'AI_UNAVAILABLE',
      'Layanan AI tidak tersedia, isi form secara manual.',
      [],
    );
  }

  const d = res.data;
  const { items, ambiguous } = mapItems(d, text);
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

  const uncertain = [];
  if (!customerName) uncertain.push('customer.name');
  if (!customerPhone) uncertain.push('customer.phone');
  if (!items.some((i) => SERVICE_CODES.has(i.catalog_code))) uncertain.push('items');
  if (!fulfillment) uncertain.push('fulfillment');
  if (fulfillment === 'pickup' && !area) uncertain.push('area');
  if (!scheduledDate) uncertain.push('scheduled_date');
  if (!scheduledSlot) uncertain.push('scheduled_slot');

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
    confidence: {},
    ambiguous,
  };
}
