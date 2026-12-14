import { ORDER_STATUSES } from '@lavestreat/shared';
import {
  emptyToNull,
  orderFields,
  orderItemsSchema,
  fulfillmentFields,
  refineFulfillment,
} from '@lavestreat/shared/schemas';
import { Router } from 'express';
import { z } from 'zod';
import {
  ADMIN_PHOTO_MAX_PER_KIND,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
} from '../../config/constants.js';
import { fieldError, notFound } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { jakartaDate } from '../../lib/time.js';
import { validate } from '../../middleware/validate.js';
import { originCheck, requireAdmin } from '../auth/middleware.js';
import { login } from '../auth/service.js';
import { createAftercareDraft, markAftercareCopied } from '../aftercare/service.js';
import { loadCatalog } from '../catalog/service.js';
import { parseChatOrder } from '../chat/service.js';
import { getCustomer, listCustomers } from '../customers/service.js';
import { getDashboard } from '../dashboard/service.js';
import { estimateItems, estimateOrder } from '../estimate/service.js';
import { renderInvoice } from '../invoice/service.js';
import {
  changeStatus,
  confirmOrder,
  createManualOrder,
  listOrders,
  patchOrder,
} from '../orders/adminService.js';
import { toAdminListItem, toAdminOrder, toPhotoSummary } from '../orders/dto.js';
import { calculate } from '../orders/pricing.js';
import { getAdminOrder } from '../orders/service.js';
import { multipartFiles } from '../photos/process.js';
import { deletePhoto, readPhoto, savePhotos, sendJpeg } from '../photos/service.js';

// Skema (API.md Bagian 4 sampai 9)

const notes = emptyToNull(z.string().trim().max(500, 'Catatan maksimal 500 karakter.').nullish());
const estimateDays = z
  .number({ error: 'Estimasi harus 1 sampai 14 hari.' })
  .int('Estimasi harus 1 sampai 14 hari.')
  .min(1, 'Estimasi harus 1 sampai 14 hari.')
  .max(14, 'Estimasi harus 1 sampai 14 hari.');
const estimateSource = z.enum(['ai', 'manual', 'baseline'], {
  error: 'Sumber estimasi tidak valid.',
});
const updatedAt = z.iso.datetime({ error: 'updated_at wajib diisi.' });

const loginSchema = z.object({
  username: z.string({ error: 'Wajib diisi.' }).trim().min(1, 'Wajib diisi.').max(100),
  password: z.string({ error: 'Wajib diisi.' }).min(1, 'Wajib diisi.').max(200),
});

const pageQuery = {
  q: z.string().trim().max(100, 'Kata kunci maksimal 100 karakter.').optional(),
  page: z.coerce.number().int().min(1).default(1),
  page_size: z.coerce.number().int().min(1).max(50).default(20),
};
const listQuery = z.object({
  status: z.enum(ORDER_STATUSES, { error: 'Status tidak dikenal.' }).optional(),
  ...pageQuery,
});

const manualSchema = z
  .object({
    ...orderFields,
    source: z.enum(['admin_manual', 'admin_ai_chat']).optional(),
    internal_notes: notes,
    estimated_days: estimateDays.nullish(),
    ai_estimate_days: z.number().int().min(1).max(14).nullish(),
    estimate_source: estimateSource.nullish(),
  })
  .superRefine(refineFulfillment);

// strictObject: status, kode, total, dan timestamp tidak boleh dikirim (ADM-07).
const patchSchema = z.strictObject({
  updated_at: updatedAt,
  customer_notes: notes,
  internal_notes: notes,
  ...Object.fromEntries(Object.entries(fulfillmentFields).map(([k, s]) => [k, s.optional()])),
  items: orderItemsSchema.optional(),
  estimated_days: estimateDays.nullish(),
  estimate_source: estimateSource.nullish(),
});

const confirmSchema = z.object({
  estimated_days: estimateDays.nullable(),
  estimate_source: estimateSource.nullish(),
  updated_at: updatedAt,
});

const statusSchema = z.object({
  to_status: z.enum(ORDER_STATUSES, { error: 'Status tidak dikenal.' }),
  note: emptyToNull(z.string().trim().max(200, 'Catatan maksimal 200 karakter.').nullish()),
  cancel_reason: emptyToNull(
    z
      .string()
      .trim()
      .min(5, 'Alasan batal 5 sampai 200 karakter.')
      .max(200, 'Alasan batal 5 sampai 200 karakter.')
      .nullish(),
  ),
  updated_at: updatedAt,
});

const previewSchema = z.object({
  items: orderItemsSchema,
  // Form memanggil pratinjau begitu item dipilih, sebelum metode dan tanggal diisi (AC-04.1).
  fulfillment: fulfillmentFields.fulfillment.default('dropoff'),
  scheduled_date: fulfillmentFields.scheduled_date.optional(),
});

const parseChatSchema = z.object({
  text: z
    .string({ error: 'Teks chat 1 sampai 2000 karakter.' })
    .trim()
    .min(1, 'Teks chat 1 sampai 2000 karakter.')
    .max(2000, 'Teks chat 1 sampai 2000 karakter.'),
});

const aftercarePatchSchema = z.object({
  copied: z.literal(true, { error: 'Nilai copied harus true.' }),
  content: z
    .string()
    .trim()
    .min(1, 'Isi draf 1 sampai 1000 karakter.')
    .max(1000, 'Isi draf 1 sampai 1000 karakter.')
    .optional(),
});

const dashboardQuery = z
  .object({
    from: z.iso.date({ error: 'Tanggal awal tidak valid.' }),
    to: z.iso.date({ error: 'Tanggal akhir tidak valid.' }),
    service: z.string().trim().max(40).optional(),
  })
  .refine((q) => q.from <= q.to, {
    path: ['to'],
    message: 'Tanggal akhir tidak boleh sebelum awal.',
  });

const uuid = z.uuid();

const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
  path: '/',
  // Tanpa `domain`: cookie milik host aplikasi itu sendiri (SEC-05, satu origin).
};

/** @param {ReturnType<import('../../middleware/rateLimit.js').createLimiters>} limiters */
export function adminRouter(limiters) {
  const router = Router();
  // `{id}` yang bukan uuid langsung dianggap tidak ada (404), supaya Prisma tidak melempar 500.
  for (const name of ['id', 'customerId', 'photoId', 'draftId']) {
    router.param(name, (req, res, next, value) =>
      uuid.safeParse(value).success ? next() : next(notFound()),
    );
  }

  // ADM-01
  router.post(
    '/auth/login',
    limiters.loginByIp,
    limiters.loginByUsername,
    validate({ body: loginSchema }),
    async (req, res) => {
      const { username, password } = req.valid.body;
      const session = await login(username, password);
      res.cookie(SESSION_COOKIE, session.token, {
        ...cookieOptions,
        maxAge: SESSION_TTL_SECONDS * 1000,
      });
      res.json({ username: session.username });
    },
  );

  router.use(requireAdmin, originCheck);

  // ADM-02, ADM-03
  router.post('/auth/logout', (req, res) => {
    res.clearCookie(SESSION_COOKIE, cookieOptions);
    res.status(204).end();
  });
  router.get('/auth/me', (req, res) => res.json({ username: req.admin.username }));

  // ADM-11 (didaftarkan sebelum rute berparameter, API.md Bagian 2): pratinjau, tidak menyimpan.
  router.post('/orders/estimate', validate({ body: previewSchema }), async (req, res) => {
    const { items, fulfillment, scheduled_date } = req.valid.body;
    // AC-04.5: layanan di luar katalog atau item kosong ditolak 422 lewat aturan harga yang sama.
    const { lines } = calculate({
      items,
      orderType: 'treatment',
      fulfillment,
      area: null,
      catalog: await loadCatalog(items.map((i) => i.catalog_code)),
    });
    res.json(
      await estimateItems({ items: lines, fulfillment, date: scheduled_date ?? jakartaDate() }),
    );
  });

  // ADM-18: ekstraksi chat WhatsApp ke form pesanan, tidak menyimpan apa pun.
  router.post('/orders/parse-chat', validate({ body: parseChatSchema }), async (req, res) => {
    res.json(await parseChatOrder(req.valid.body.text));
  });

  // ADM-04
  router.get('/orders', validate({ query: listQuery }), async (req, res) => {
    const { page, page_size } = req.valid.query;
    const { rows, total } = await listOrders(req.valid.query);
    res.json({ data: rows.map(toAdminListItem), page, page_size, total });
  });

  // ADM-05
  router.post('/orders', validate({ body: manualSchema }), async (req, res) => {
    res.status(201).json(toAdminOrder(await createManualOrder(req.valid.body)));
  });

  // ADM-06
  router.get('/orders/:id', async (req, res) => {
    res.json(toAdminOrder(await getAdminOrder(req.params.id)));
  });

  // ADM-07
  router.patch('/orders/:id', validate({ body: patchSchema }), async (req, res) => {
    res.json(toAdminOrder(await patchOrder(req.params.id, req.valid.body)));
  });

  // ADM-08
  router.post('/orders/:id/confirm', validate({ body: confirmSchema }), async (req, res) => {
    res.json(toAdminOrder(await confirmOrder(req.params.id, req.valid.body)));
  });

  // ADM-09
  router.post('/orders/:id/status', validate({ body: statusSchema }), async (req, res) => {
    res.json(toAdminOrder(await changeStatus(req.params.id, req.valid.body)));
  });

  // ADM-10
  router.post('/orders/:id/estimate', async (req, res) => {
    res.json(await estimateOrder(req.params.id));
  });

  // ADM-12: satu parser multipart khusus rute ini (batas 5 MB per berkas, D-02).
  router.post('/orders/:id/photos', multipartFiles(ADMIN_PHOTO_MAX_PER_KIND), async (req, res) => {
    const photos = await savePhotos(req.params.id, req.body?.kind, req.files);
    res.status(201).json({ photos: photos.map(toPhotoSummary) });
  });

  // ADM-13
  router.delete('/orders/:id/photos/:photoId', async (req, res) => {
    await deletePhoto(req.params.id, req.params.photoId);
    res.status(204).end();
  });

  // ADM-14: semua kind, termasuk before_customer.
  router.get('/orders/:id/photos/:photoId', async (req, res) => {
    const data = await readPhoto({ orderId: req.params.id, photoId: req.params.photoId });
    if (!data) throw notFound();
    sendJpeg(res, data, req.params.photoId);
  });

  // ADM-15: boleh status apa pun; peringatan foto lewat header (AC-03.5).
  router.get('/orders/:id/invoice', async (req, res) => {
    const exists = await prisma.order.findUnique({
      where: { id: req.params.id },
      select: { id: true },
    });
    if (!exists) throw notFound();
    const { pdf, warnings, code } = await renderInvoice(req.params.id, { includeContact: true });
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="nota-${code}.pdf"`,
      'Cache-Control': 'private, no-store',
    });
    if (warnings.length) res.set('X-Invoice-Warning', warnings.join(','));
    res.send(pdf);
  });

  // ADM-16, ADM-17: draf pesan after-care
  router.post('/orders/:id/aftercare', async (req, res) => {
    res.status(201).json(await createAftercareDraft(req.params.id));
  });
  router.patch(
    '/aftercare/:draftId',
    validate({ body: aftercarePatchSchema }),
    async (req, res) => {
      res.json(await markAftercareCopied(req.params.draftId, req.valid.body));
    },
  );

  // ADM-21
  router.get('/dashboard', validate({ query: dashboardQuery }), async (req, res) => {
    const { service } = req.valid.query;
    if (service) {
      const entry = await prisma.catalogItem.findUnique({
        where: { code: service },
        select: { type: true },
      });
      if (entry?.type !== 'service') throw fieldError('service', 'Layanan tidak dikenal.');
    }
    res.json(await getDashboard(req.valid.query));
  });

  // ADM-19, ADM-20
  router.get('/customers', validate({ query: z.object(pageQuery) }), async (req, res) => {
    res.json(await listCustomers(req.valid.query));
  });
  router.get('/customers/:customerId', async (req, res) => {
    res.json(await getCustomer(req.params.customerId));
  });

  return router;
}
