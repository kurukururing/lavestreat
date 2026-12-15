import { z } from 'zod';
import { AFTERCARE_MAX_DRAFTS } from '../../config/constants.js';
import { postAi } from '../../lib/aiClient.js';
import { AppError, fieldError, notFound } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { toAftercare } from '../orders/dto.js';

const aftercareApiSchema = z.object({
  message: z.string().trim().min(1),
  model: z.string().min(1).max(100),
});

/**
 * ADM-16: Buat draf pesan edukasi after-care lewat ai-service (`POST /generate/aftercare`) dan simpan.
 * Hanya untuk pesanan berstatus `done`, maksimal 5 draf. Muatan hanya nama depan dan kode layanan
 * (AC-06.3): `customer_notes` adalah teks bebas yang bisa memuat telepon atau alamat, jadi tidak dikirim.
 * @param {string} orderId
 */
export async function createAftercareDraft(orderId) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      status: true,
      customer_name_snapshot: true,
      items: { select: { catalog_code: true, item_type: true } },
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

  const firstName = order.customer_name_snapshot.trim().split(/\s+/)[0] || 'Pelanggan';
  const services = order.items.filter((i) => i.item_type === 'service').map((i) => i.catalog_code);

  const apiRes = await postAi(
    '/generate/aftercare',
    // Pesanan tidak punya kolom bahan; ai-service menurunkan bahan dari layanan.
    { first_name: firstName, services, material_notes: [] },
    aftercareApiSchema,
  );
  if (!apiRes) {
    throw new AppError(503, 'AI_UNAVAILABLE', 'Draft tidak tersedia saat ini.', []);
  }

  const draft = await prisma.$transaction(async (tx) => {
    // Kunci baris pesanan lalu hitung ulang: dua klik bersamaan tidak boleh sama-sama lolos
    // pemeriksaan di atas dan menghasilkan draf ke-6 (AC-06.6).
    await tx.$queryRaw`SELECT id FROM orders WHERE id = ${order.id}::uuid FOR UPDATE`;
    const count = await tx.aftercareMessage.count({ where: { order_id: order.id } });
    if (count >= AFTERCARE_MAX_DRAFTS) throw fieldError('aftercare', 'Batas 5 draf tercapai.');
    return tx.aftercareMessage.create({
      data: { order_id: order.id, content: apiRes.message, model_name: apiRes.model },
    });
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
