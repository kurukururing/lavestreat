import { prisma } from '../../lib/prisma.js';
import { firstPhotoData } from '../photos/service.js';
import { buildInvoicePdf } from './pdf.js';

/**
 * Nota dari pesanan yang sama, tanpa input ulang (AC-03.5). Foto `before_customer` tidak dimuat.
 * @param {string} orderId
 * @param {{ includeContact: boolean }} options
 * @returns {Promise<{ pdf: Buffer, warnings: string[], code: string }>}
 */
export async function renderInvoice(orderId, options) {
  const order = await prisma.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { customer: true, items: { orderBy: { created_at: 'asc' } } },
  });
  const treatment = order.order_type === 'treatment';
  const photos = treatment
    ? {
        before: await firstPhotoData(orderId, 'before'),
        after: await firstPhotoData(orderId, 'after'),
      }
    : { before: null, after: null };
  const warnings = treatment
    ? [!photos.before && 'missing_before_photo', !photos.after && 'missing_after_photo'].filter(
        Boolean,
      )
    : [];
  return { pdf: await buildInvoicePdf(order, photos, options), warnings, code: order.code };
}
