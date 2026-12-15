import { AtSign, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router';

import logoUrl from '@/assets/logo-lave.png';
import workshopSrc from '@/assets/login-hero.webp';
import { LazyImage } from '@/components/ui/lazy-image';
import { Logo } from '@/components/ui/logo';
import { BUSINESS } from '@/lib/business';

const EXPLORE = [
  { label: 'Layanan & tarif', to: '/layanan' },
  { label: 'Cara kerja', to: '/cara-kerja' },
  { label: 'Galeri', to: '/galeri' },
  { label: 'Lacak pesanan', to: '/lacak' },
];

const link =
  '-my-2.5 inline-flex min-h-11 items-center rounded-sm text-sm text-inverse-muted-foreground outline-none hover:text-inverse-foreground focus-visible:focus-ring';

function Column({ title, children }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h2 className="text-sm font-medium text-inverse-foreground">{title}</h2>
      {children}
    </div>
  );
}

function IconLine({ icon: Icon, children }) {
  return (
    <p className="flex items-start gap-2 text-sm text-inverse-muted-foreground">
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {/* Email tanpa spasi melebihi kolom 2-grid di 360 px; izinkan pecah di mana saja. */}
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </p>
  );
}

/**
 * Footer portal pembeli: pita foto workshop dengan wordmark raksasa, lalu kolom
 * tautan dan kontak di navy. `compact` menghilangkan pita foto. Tautan Privasi wajib (SEC-14).
 * @param {{ compact?: boolean }} props
 */
export function PublicFooter({ compact = false }) {
  return (
    <footer className="bg-inverse text-inverse-foreground">
      {!compact && (
        <div className="relative isolate overflow-hidden">
          <LazyImage
            src={workshopSrc}
            alt=""
            className="absolute inset-0 -z-10 size-full object-cover"
          />
          <span className="absolute inset-0 -z-10 bg-inverse/75" aria-hidden="true" />
          <div
            className="mx-auto flex w-full max-w-312 items-center gap-3 px-4 py-14 lg:gap-8 lg:px-6 lg:py-28"
            aria-hidden="true"
          >
            <span className="flex size-[13vw] max-h-44 max-w-44 shrink-0 items-center justify-center rounded-full bg-card">
              <img src={logoUrl} alt="" className="size-3/4 object-contain" />
            </span>
            <p className="text-wordmark whitespace-nowrap">Lave Streat</p>
          </div>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-312 flex-col gap-10 px-4 pt-12 pb-8 lg:px-6 lg:pt-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[minmax(0,1.6fr)_1fr_1fr_1.3fr] lg:gap-12">
          <div className="col-span-2 flex flex-col gap-4 lg:col-span-1">
            <Logo tone="dark" />
            <p className="max-w-85 text-sm text-inverse-muted-foreground">{BUSINESS.tagline}</p>
          </div>
          <Column title="Jelajahi">
            <ul className="flex flex-col gap-2.5">
              {EXPLORE.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className={link}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </Column>
          <Column title="Kontak">
            <IconLine icon={Phone}>WhatsApp {BUSINESS.whatsapp}</IconLine>
            <IconLine icon={Mail}>
              {/* Titik putus setelah @ agar di 360 px terbaca "lavestreat@ / gmail.com". */}
              {BUSINESS.email.split('@')[0]}@<wbr />
              {BUSINESS.email.split('@')[1]}
            </IconLine>
            <IconLine icon={AtSign}>{BUSINESS.instagram}</IconLine>
          </Column>
          <div className="col-span-2 lg:col-span-1">
            <Column title="Lokasi">
              <IconLine icon={MapPin}>{BUSINESS.address}</IconLine>
              <IconLine icon={Clock}>{BUSINESS.hours}</IconLine>
            </Column>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-inverse-foreground/15 pt-6 text-xs font-medium">
          <p className="text-inverse-muted-foreground">© 2026 Lave Streat</p>
          <Link
            to="/privasi"
            className="-my-3.5 inline-flex min-h-11 items-center rounded-sm text-inverse-link outline-none hover:underline focus-visible:focus-ring"
          >
            Privasi
          </Link>
        </div>
      </div>
    </footer>
  );
}
