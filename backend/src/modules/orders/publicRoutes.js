import { publicOrderSchema } from '@lavestreat/shared/schemas';
import { Router } from 'express';
import { CUSTOMER_PHOTO_MAX, MAX_ADVANCE_DAYS, SHIPPING, SLOTS } from '../../config/constants.js';
import { AppError } from '../../lib/errors.js';
import { parseOrThrow } from '../../middleware/validate.js';
import { listActiveCatalog } from '../catalog/service.js';
import { renderInvoice } from '../invoice/service.js';
import { readPhoto, sendJpeg } from '../photos/service.js';
import { multipartFiles, processPhotos } from '../photos/process.js';
import { generateCode } from './code.js';
import { toCreatedSummary, toPublicOrder } from './dto.js';
import {
  TRACK_NOT_FOUND,
  findByIdempotencyKey,
  findPublicOrder,
  hashIp,
  insertOrder,
  prepareOrder,
  readIdempotencyKey,
} from './service.js';

/** Body JSON, atau bagian `data` pada multipart (API PUB-02). */
function readOrderBody(req) {
  if (!req.is('multipart/form-data')) return req.body ?? {};
  try {
    return JSON.parse(req.body?.data ?? '');
  } catch {
    throw new AppError(422, 'VALIDATION_ERROR', 'Data yang dikirim belum valid.', [
      { field: 'data', message: 'Data pesanan tidak valid.' },
    ]);
  }
}

/** @param {ReturnType<import('../../middleware/rateLimit.js').createLimiters>} limiters */
export function publicRouter(limiters) {
  const router = Router();
  const trackChain = [limiters.track, limiters.trackGuard.middleware];

  /** Muat pesanan untuk lacak; kode salah format dan tidak ada memakai pesan identik (AC-01.9). */
  const loadTracked = async (req) => {
    const order = await findPublicOrder(req.params.code);
    if (!order) {
      await limiters.trackGuard.miss(req);
      throw new AppError(404, 'NOT_FOUND', TRACK_NOT_FOUND);
    }
    return order;
  };

  // PUB-01
  router.get('/catalog', limiters.general, async (req, res) => {
    res.json({
      items: await listActiveCatalog(),
      shipping: SHIPPING,
      slots: SLOTS,
      max_advance_days: MAX_ADVANCE_DAYS,
    });
  });

  // PUB-02
  router.post(
    '/orders',
    limiters.createOrderHourly,
    limiters.createOrderDaily,
    multipartFiles(CUSTOMER_PHOTO_MAX),
    async (req, res) => {
      const raw = readOrderBody(req);
      // GAP-11: honeypot terisi dibalas 201 palsu tanpa menyimpan, agar bot tidak belajar.
      if (typeof raw.website === 'string' && raw.website.trim() !== '') {
        return res.status(201).json({
          code: generateCode(),
          status: 'pending_confirmation',
          subtotal_idr: 0,
          shipping_idr: 0,
          total_idr: 0,
        });
      }
      const key = readIdempotencyKey(req);
      // AUDIT D-05: kunci yang sama mengembalikan pesanan yang sama tanpa batas waktu.
      if (key) {
        const existing = await findByIdempotencyKey(key);
        if (existing) return res.status(200).json(toCreatedSummary(existing));
      }
      const data = parseOrThrow(publicOrderSchema, raw);
      const { phone, priced } = await prepareOrder(data);
      // Semua foto diproses sebelum transaksi: satu gagal, seluruh pesanan ditolak (EC-15).
      const photos = await processPhotos(req.files);
      const order = await insertOrder({
        data,
        phone,
        priced,
        source: 'public',
        status: 'pending_confirmation',
        extra: { idempotency_key: key, client_ip_hash: hashIp(req.ip) },
        photos,
        photoMeta: { kind: 'before_customer', uploaded_by: 'customer' },
      });
      res.status(order.replayed ? 200 : 201).json(toCreatedSummary(order));
    },
  );

  // PUB-03
  router.get('/orders/:code', ...trackChain, async (req, res) => {
    res.json(toPublicOrder(await loadTracked(req)));
  });

  const resultsVisible = (order) => order.status === 'done' || order.status === 'completed';

  // PUB-04: semua kegagalan memakai 404 dengan pesan sama agar keberadaan foto tidak bocor.
  router.get('/orders/:code/photos/:photoId', ...trackChain, async (req, res) => {
    const order = await loadTracked(req);
    const data =
      resultsVisible(order) &&
      /^[0-9a-f-]{36}$/i.test(req.params.photoId) &&
      (await readPhoto({
        orderId: order.id,
        photoId: req.params.photoId,
        kinds: ['before', 'after'],
      }));
    if (!data) throw new AppError(404, 'NOT_FOUND', TRACK_NOT_FOUND);
    sendJpeg(res, data, req.params.photoId);
  });

  // PUB-05: hanya Selesai atau Diambil/Diantar (AC-03.8, EC-21). Tanpa kontak dan alamat.
  router.get('/orders/:code/invoice', ...trackChain, async (req, res) => {
    const order = await loadTracked(req);
    if (!resultsVisible(order)) {
      throw new AppError(403, 'INVOICE_NOT_AVAILABLE', 'Nota tersedia setelah pesanan selesai.');
    }
    const { pdf, code } = await renderInvoice(order.id, { includeContact: false });
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="nota-${code}.pdf"`,
      'Cache-Control': 'private, no-store',
    });
    res.send(pdf);
  });

  return router;
}
