import { MapPin, MessageCircle } from 'lucide-react';

import { Container } from '@/components/layout/PublicLayout';
import { SectionLabel } from '@/components/ui/section-heading';
import { ArrowLink } from '@/features/public/ArrowLink';
import { ShippingHours } from '@/features/public/ShippingHours';
import { BUSINESS } from '@/lib/business';
import { cn } from '@/lib/utils';

/**
 * Bagian ajakan (DESIGN v1.3, pengganti form booking referensi: tidak ada form kontak, PG-10):
 * judul + tombol ke `/pesan` dan kartu ongkir serta jam kerja.
 */
export function OrderCta({ className }) {
  return (
    <section aria-labelledby="ajakan-judul" className={cn('bg-card py-14 lg:py-28', className)}>
      <Container className="flex flex-col gap-8 lg:gap-12">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_28rem] lg:items-end lg:gap-16">
          <div data-reveal className="flex flex-col items-start gap-4">
            <SectionLabel>Pesan sekarang</SectionLabel>
            <h2 id="ajakan-judul" className="text-h1-lg text-brand-900 lg:text-h1-xl">
              Siap dijemput <em className="accent-serif text-brand-700">hari ini?</em>
            </h2>
            <p className="max-w-130 text-base text-muted-foreground">
              Pilih layanan dan slot jemput dalam beberapa menit. Pembayaran lewat QRIS di WhatsApp
              setelah pesanan dikonfirmasi.
            </p>
            <ArrowLink to="/pesan" className="mt-2">
              Pesan Sekarang
            </ArrowLink>
            {/* Daftar biasa: ikon tidak boleh jadi anak langsung <dl> (Lighthouse definition-list). */}
            <ul className="mt-4 flex flex-wrap gap-x-10 gap-y-4 text-sm">
              {[
                [MessageCircle, 'WhatsApp', BUSINESS.whatsapp],
                [MapPin, 'Outlet', 'Sidoarjo'],
              ].map(([Icon, label, value]) => (
                <li key={label} className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-full bg-accent text-accent-foreground">
                    <Icon className="size-4.5" aria-hidden="true" />
                  </span>
                  <p className="flex flex-col">
                    <span className="text-xs text-muted-foreground">{label}</span>
                    <span className="font-medium text-brand-900">{value}</span>
                  </p>
                </li>
              ))}
            </ul>
          </div>
          <div data-reveal className="rounded-3xl bg-background px-5 py-3 lg:px-7 lg:py-5">
            <h3 className="pt-2 text-h3 text-brand-900">Ongkir dan jam kerja</h3>
            <ShippingHours className="[&>div+div]:border-t [&>div+div]:border-border" />
          </div>
        </div>
      </Container>
    </section>
  );
}
