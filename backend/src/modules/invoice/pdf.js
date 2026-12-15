import { AREA_LABELS } from '@lavestreat/shared';
import PDFDocument from 'pdfkit';
import { jakartaDate } from '../../lib/time.js';
import { estimatedDoneDate } from '../orders/dto.js';

// Nota minimum AC-03.4 (Q-09 masih terbuka: logo, alamat, dan nomor usaha ditambah setelah PIC
// menjawab). Semua teks pengguna dicetak sebagai teks polos dan dipotong (AC-03.7).

const rupiah = (n) => `Rp${n.toLocaleString('id-ID')}`;
const clip = (text, max) => {
  const s = String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const formatDate = (ymd) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

const PHOTO_W = 235;
const PHOTO_H = 176;

/**
 * Bangun PDF nota dari data pesanan dan snapshot item (AC-03.5, AC-03.6).
 * @param {object} order pesanan dengan `items` (snapshot) dan `customer`
 * @param {{ before: Buffer|null, after: Buffer|null }} photos JPEG hasil modul foto
 * @param {{ includeContact: boolean }} options kontak dan alamat hanya di nota admin
 * @returns {Promise<Buffer>}
 */
export function buildInvoicePdf(order, photos, { includeContact }) {
  const doc = new PDFDocument({ size: 'A4', margin: 48, info: { Title: `Nota ${order.code}` } });
  const chunks = [];
  doc.on('data', (c) => chunks.push(c));
  const done = new Promise((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  const left = doc.page.margins.left;
  const width = doc.page.width - left - doc.page.margins.right;

  // Identitas usaha
  doc.font('Helvetica-Bold').fontSize(18).text('LAVE STREAT');
  doc.font('Helvetica').fontSize(9).fillColor('#444444');
  doc.text('Cuci dan perawatan sepatu · Sidoarjo dan Surabaya');
  doc.text('Prototype Asah 2026');
  doc.moveDown();

  doc.fillColor('#000000').font('Helvetica-Bold').fontSize(13).text(`NOTA ${order.code}`);
  doc.font('Helvetica').fontSize(10);
  doc.text(`Tanggal: ${formatDate(jakartaDate(order.created_at))}`);
  doc.moveDown(0.5);

  // Data pembeli
  doc.font('Helvetica-Bold').text('Pembeli');
  doc.font('Helvetica').text(clip(order.customer_name_snapshot, 80));
  if (includeContact) {
    doc.text(order.customer.phone_e164);
    if (order.address_text) doc.text(clip(order.address_text, 300), { width });
  }
  const method =
    order.fulfillment === 'pickup'
      ? `Dijemput kurir (${AREA_LABELS[order.area] ?? '-'})`
      : 'Antar sendiri ke outlet';
  doc.text(`Metode: ${method}`);
  doc.moveDown();

  // Rincian item dari snapshot
  const cols = [left, left + 250, left + 300, left + 400];
  const row = (cells, bold = false) => {
    const y = doc.y;
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica');
    doc.text(cells[0], cols[0], y, { width: 240 });
    const yEnd = doc.y;
    doc.text(cells[1], cols[1], y, { width: 45, align: 'right' });
    doc.text(cells[2], cols[2], y, { width: 95, align: 'right' });
    doc.text(cells[3], cols[3], y, { width: width - 400, align: 'right' });
    doc.x = left;
    doc.y = Math.max(yEnd, doc.y) + 4;
  };
  row(['Item', 'Qty', 'Harga satuan', 'Subtotal'], true);
  for (const i of order.items) {
    row([
      clip(i.name_snapshot, 60),
      String(i.qty),
      rupiah(i.unit_price_snapshot),
      rupiah(i.line_total),
    ]);
  }
  doc
    .moveTo(left, doc.y)
    .lineTo(left + width, doc.y)
    .strokeColor('#999999')
    .stroke();
  doc.moveDown(0.5);
  row(['Subtotal', '', '', rupiah(order.subtotal_idr)]);
  row(['Ongkir', '', '', rupiah(order.shipping_idr)]);
  row(['Total', '', '', rupiah(order.total_idr)], true);
  doc.moveDown();

  // Estimasi (BR-09)
  doc.font('Helvetica');
  if (order.estimated_days) {
    const doneDate = estimatedDoneDate(order);
    const due = doneDate ? ` · perkiraan selesai ${formatDate(doneDate)}` : '';
    doc.text(`Estimasi pengerjaan: ±${order.estimated_days} hari${due}`);
  } else {
    doc.text('Estimasi pengerjaan: belum tersedia');
  }
  doc.moveDown();

  // Foto before-after (tidak untuk produk saja)
  if (order.order_type === 'treatment') {
    if (doc.y + PHOTO_H + 40 > doc.page.height - doc.page.margins.bottom) doc.addPage();
    const top = doc.y;
    [
      ['Sebelum', photos.before],
      ['Sesudah', photos.after],
    ].forEach(([label, data], idx) => {
      const x = left + idx * (PHOTO_W + 14);
      doc.font('Helvetica-Bold').text(label, x, top);
      const y = top + 16;
      if (data) {
        doc.image(data, x, y, { fit: [PHOTO_W, PHOTO_H], align: 'center', valign: 'center' });
      } else {
        doc.rect(x, y, PHOTO_W, PHOTO_H).strokeColor('#999999').stroke();
        doc.font('Helvetica').fillColor('#666666');
        doc.text('Foto belum tersedia', x, y + PHOTO_H / 2 - 6, {
          width: PHOTO_W,
          align: 'center',
        });
        doc.fillColor('#000000');
      }
    });
    doc.x = left;
    doc.y = top + 16 + PHOTO_H + 16;
  }

  doc.font('Helvetica-Bold').text('Pembayaran melalui QRIS di WhatsApp.', left, doc.y, { width });
  doc.end();
  return done;
}
