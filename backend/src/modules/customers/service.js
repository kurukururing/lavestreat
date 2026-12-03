import { STATUS_LABELS } from '@lavestreat/shared';
import { notFound } from '../../lib/errors.js';
import { phoneFragment } from '../../lib/phone.js';
import { prisma } from '../../lib/prisma.js';
import { fromDbDate } from '../../lib/time.js';

const toCustomer = (c) => ({
  id: c.id,
  name: c.name,
  phone: c.phone_e164,
  email: c.email,
  created_at: c.created_at.toISOString(),
});

/** ADM-19: cari nama atau nomor (normalisasi D-15), terbaru dulu. */
export async function listCustomers({ q, page, page_size }) {
  const where = {};
  if (q) {
    const or = [{ name: { contains: q, mode: 'insensitive' } }];
    const phone = phoneFragment(q);
    if (phone) or.push({ phone_e164: { contains: phone } });
    where.OR = or;
  }
  const [total, rows] = await prisma.$transaction([
    prisma.customer.count({ where }),
    prisma.customer.findMany({
      where,
      include: { _count: { select: { orders: true } } },
      orderBy: { created_at: 'desc' },
      skip: (page - 1) * page_size,
      take: page_size,
    }),
  ]);
  return {
    data: rows.map((c) => ({ ...toCustomer(c), orders_count: c._count.orders })),
    page,
    page_size,
    total,
  };
}

/** ADM-20: kontak dan seluruh pesanan pelanggan, terbaru dulu. */
export async function getCustomer(id) {
  const c = await prisma.customer.findUnique({
    where: { id },
    include: { orders: { orderBy: { created_at: 'desc' } } },
  });
  if (!c) throw notFound();
  return {
    ...toCustomer(c),
    orders: c.orders.map((o) => ({
      id: o.id,
      code: o.code,
      status: o.status,
      status_label: STATUS_LABELS[o.status],
      order_type: o.order_type,
      total_idr: o.total_idr,
      scheduled_date: fromDbDate(o.scheduled_date),
      created_at: o.created_at.toISOString(),
    })),
  };
}
