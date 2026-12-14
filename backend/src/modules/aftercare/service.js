import { z } from 'zod';
import { AFTERCARE_MAX_DRAFTS } from '../../config/constants.js';
import { postAi, selectPrimaryService } from '../../lib/aiClient.js';
import { AppError, fieldError, notFound } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { toAftercare } from '../orders/dto.js';

const aftercareApiSchema = z.object({
  order_code: z.string(),
  message: z.string().trim().min(1),
  source: z.enum(['genai', 'fallback']),
});

/**
 * ADM-16: Buat draf pesan edukasi after-care lewat API Vercel (`POST /aftercare`) dan simpan.
 * Hanya untuk pesanan berstatus `done`, maksimal 5 draf. Prompt hanya memuat nama depan (AC-06.3).
 * @param {string} orderId
 */
export async function createAftercareDraft(orderId) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      code: true,
      status: true,
      customer_name_snapshot: true,
      customer_notes: true,
      items: { select: { catalog_code: true, item_type: true, name_snapshot: true } },
      _count: { select: { aftercare_messages: true } },
    },
  });
  if (!order) throw notFound();
  if (order.status !== 'done') {
    throw fieldError('status', 'Draf hanya dapat dibuat saat status Selesai.');
  }
  if (order._count.aftercare_messages >= AFTERCARE_MAX_DRAFTS) {
    throw fieldError('aftercare', 'Batas 5 draf tercapai.');
  }

  const primary = selectPrimaryService(order.items);
  const firstName = order.customer_name_snapshot.trim().split(/\s+/)[0] || 'Pelanggan';
  const addonNames = order.items
    .filter((i) => i.item_type === 'addon')
    .map((i) => i.name_snapshot);

  const apiRes = await postAi(
    '/aftercare',
    {
      customer_name: firstName,
      order_code: order.code,
      primary_catalog_code: primary.code,
      shoe_material: primary.material,
      dirt_level: 'sedang',
      addon_names: addonNames,
      extra_notes: order.customer_notes ?? null,
    },
    aftercareApiSchema,
  );
  if (!apiRes) {
    throw new AppError(
      503,
      'AI_UNAVAILABLE',
      'Layanan AI tidak tersedia. Coba lagi nanti.',
      [],
    );
  }

  const draft = await prisma.aftercareMessage.create({
    data: {
      order_id: order.id,
      content: apiRes.message,
      model_name: apiRes.source,
    },
  });
  return toAftercare(draft);
}

/**
 * ADM-17: Tandai draf after-care sudah disalin (dan perbarui isi jika admin mengeditnya).
 * @param {string} draftId
 * @param {{ copied: true, content?: string }} input
 */
export async function markAftercareCopied(draftId, { content }) {
  const existing = await prisma.aftercareMessage.findUnique({
    where: { id: draftId },
    select: { id: true },
  });
  if (!existing) throw notFound();

  const updated = await prisma.aftercareMessage.update({
    where: { id: draftId },
    data: {
      copied_at: new Date(),
      ...(content !== undefined ? { content } : {}),
    },
  });
  return toAftercare(updated);
}
