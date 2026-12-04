import { ClipboardList, Search, Truck } from 'lucide-react';

import { Container } from '@/components/layout/PublicLayout';
import { SectionHeading } from '@/components/ui/section-heading';

const STEPS = [
  {
    icon: ClipboardList,
    title: 'Pilih layanan & jadwal',
    text: 'Pilih layanan, jumlah pasang, dan slot jemput. Total termasuk ongkir tampil sebelum dikirim.',
    short: 'Total termasuk ongkir tampil sebelum dikirim.',
  },
  {
    icon: Truck,
    title: 'Kurir menjemput',
    text: 'Pemilik mengonfirmasi pesanan, lalu kurir mengambil sepatu di alamat Anda.',
    short: 'Setelah dikonfirmasi, kurir datang ke alamat Anda.',
  },
  {
    icon: Search,
    title: 'Pantau & terima',
    text: 'Lacak status dengan ID pesanan, lihat foto sebelum–sesudah, dan unduh nota.',
    short: 'Lacak dengan ID, lihat foto, unduh nota.',
  },
];

/** Bagian "Cara kerja" tiga langkah (DESIGN v1.3), dipakai di Beranda (PG-1) dan Cara kerja (PG-8). */
export function HowItWorks() {
  return (
    <section aria-labelledby="cara-judul" className="bg-card py-14 lg:py-28">
      <Container className="flex flex-col gap-8 lg:gap-14">
        <SectionHeading
          id="cara-judul"
          eyebrow="Cara kerja"
          align="center"
          className="self-center"
          title="Tiga langkah, sepatu kembali bersih"
        />
        <ol className="grid gap-4 md:grid-cols-3 lg:gap-6">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              data-reveal
              className="flex flex-col gap-4 rounded-3xl bg-background p-6 lg:gap-6 lg:p-8"
            >
              <div className="flex items-center justify-between">
                <span className="text-display-lg text-brand-700" aria-hidden="true">
                  <span className="accent-serif">{String(i + 1).padStart(2, '0')}</span>
                </span>
                <span className="flex size-12 items-center justify-center rounded-full bg-card text-primary shadow-xs">
                  <s.icon className="size-5.5" aria-hidden="true" />
                </span>
              </div>
              <h3 className="text-h2 text-brand-900">
                <span className="sr-only">Langkah {i + 1}: </span>
                {s.title}
              </h3>
              <p className="text-sm text-muted-foreground lg:text-base">
                <span className="lg:hidden">{s.short}</span>
                <span className="hidden lg:inline">{s.text}</span>
              </p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
