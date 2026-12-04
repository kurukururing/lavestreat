import { useState } from 'react';
import { BadgeCheck, Droplets, Search, Sparkles, Truck } from 'lucide-react';
import { Link, useNavigate } from 'react-router';

import heroSrc from '@/assets/beranda/deep-clean.webp';
import teknisiSrc from '@/assets/beranda/teknisi.webp';
import { Container } from '@/components/layout/PublicLayout';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LazyImage } from '@/components/ui/lazy-image';
import { SectionHeading, SectionLabel } from '@/components/ui/section-heading';
import { StickyActionBar } from '@/components/ui/sticky-action-bar';
import { ArrowLink } from '@/features/public/ArrowLink';
import { BeforeAfterShowcase } from '@/features/public/BeforeAfterShowcase';
import { HowItWorks } from '@/features/public/HowItWorks';
import { Money } from '@/features/public/Money';
import { OrderCta } from '@/features/public/OrderCta';
import { ServiceCatalog } from '@/features/public/ServiceCatalog';
import { useCatalog } from '@/hooks/useCatalog';

const FEATURES = [
  {
    icon: Sparkles,
    title: '100% manual',
    text: 'Tanpa mesin cuci otomatis yang bisa merusak lem dan jahitan.',
  },
  {
    icon: Droplets,
    title: 'Sesuai material',
    text: 'Leather lotion untuk kulit, suede lotion untuk suede.',
  },
  {
    icon: Truck,
    title: 'Antar-jemput',
    text: 'Kurir ke rumah atau kantor di Sidoarjo dan Surabaya.',
  },
  {
    icon: BadgeCheck,
    title: 'Foto before-after',
    text: 'Lihat hasilnya di halaman lacak setelah selesai.',
  },
];

// Angka dari Figma Hi-fi (keputusan 22 Nov 2026: tanpa label dummy di UI).
const STATS = [
  { value: '23', label: 'pesanan terlayani', short: 'pesanan' },
  { value: '5', label: 'jenis treatment', short: 'treatment' },
  { value: '3', label: 'anggota tim', short: 'anggota tim' },
];

/** Form lacak cepat di hero. ID dibawa lewat state navigasi agar tidak tercatat di URL. */
function QuickTrack() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  function onSubmit(e) {
    e.preventDefault();
    const value = code.trim();
    if (!value) {
      setError('Masukkan ID pesanan.');
      return;
    }
    navigate('/lacak', { state: { code: value } });
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex w-full flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-md lg:border-0 lg:p-5 lg:shadow-lg"
    >
      <label htmlFor="lacak-cepat" className="text-sm font-medium text-brand-900">
        Sudah pesan? Lacak dengan ID<span className="hidden lg:inline"> pesanan</span>
      </label>
      <div className="flex gap-2">
        <div className="min-w-0 flex-1">
          <Input
            id="lacak-cepat"
            icon={Search}
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              if (error) setError('');
            }}
            placeholder="LS-7K3M9QA2"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={20}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'lacak-cepat-galat' : undefined}
          />
        </div>
        <Button type="submit">Cari</Button>
      </div>
      {error && (
        <p id="lacak-cepat-galat" role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}

function Hero() {
  const { minPrice } = useCatalog();
  return (
    <section aria-labelledby="hero-judul" className="relative bg-card">
      {/* Foto penuh selebar layar (DESIGN v1.3 PG-1). Hero tidak dianimasikan (LCP). */}
      <div className="relative isolate flex min-h-140 items-end overflow-hidden bg-inverse lg:min-h-170">
        <img
          src={heroSrc}
          alt="Tangan teknisi mencuci sepatu kanvas putih di baskom berbusa"
          fetchPriority="high"
          className="absolute inset-0 -z-10 size-full object-cover object-[30%_50%]"
        />
        <span className="absolute inset-0 -z-10 hero-scrim" aria-hidden="true" />
        <Container className="flex flex-col gap-8 pt-24 pb-8 lg:flex-row lg:items-end lg:justify-between lg:pb-14">
          <div className="flex max-w-170 flex-col items-start gap-5">
            <SectionLabel tone="inverse">Jasa cuci sepatu · Sidoarjo & Surabaya</SectionLabel>
            <h1 id="hero-judul" className="text-display text-inverse-foreground lg:text-display-xl">
              Sepatu bersih lagi,{' '}
              <em className="accent-serif text-inverse-link">tanpa keluar rumah.</em>
            </h1>
            <p className="max-w-130 text-base text-inverse-muted-foreground lg:text-lg">
              Pesan dari ponsel, kurir menjemput, dan Anda bisa memantau status serta foto hasilnya
              cukup dengan ID pesanan.
            </p>
            <div className="hidden flex-wrap gap-3 lg:flex">
              <ArrowLink to="/pesan">Pesan Sekarang</ArrowLink>
              <ArrowLink to="/layanan" tone="ghost">
                Lihat tarif
              </ArrowLink>
            </div>
            <dl className="mt-2 grid w-full grid-cols-3 gap-3 border-t border-inverse-foreground/20 pt-5 lg:flex lg:w-auto lg:gap-x-8">
              {[
                [STATS[0].value, STATS[0].label],
                ['1–4 hari', 'estimasi pengerjaan'],
                [<Money key="m" value={minPrice} />, 'harga mulai per pasang'],
              ].map(([value, label]) => (
                <div key={label} className="flex flex-col-reverse">
                  <dt className="text-xs text-inverse-muted-foreground">{label}</dt>
                  <dd className="text-h3 text-inverse-foreground lg:text-h2">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Container>
      </div>
      {/* Satu form saja (id unik): di ponsel di bawah foto, di ≥ lg melayang di kanan bawah hero. */}
      <div className="lg:pointer-events-none lg:absolute lg:inset-x-0 lg:bottom-14">
        <Container className="py-5 lg:flex lg:justify-end lg:py-0">
          <div className="lg:pointer-events-auto lg:w-90">
            <QuickTrack />
          </div>
        </Container>
      </div>
    </section>
  );
}

/** Strip keunggulan di bawah hero (pengganti strip logo media referensi, tanpa klaim pihak ketiga). */
function FeatureStrip() {
  return (
    <section aria-label="Keunggulan singkat" className="border-y border-border bg-card">
      <Container>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-3 py-5 lg:flex lg:justify-between lg:py-7">
          {FEATURES.map((f) => (
            <li
              key={f.title}
              className="flex items-center gap-2.5 text-sm font-medium text-brand-900 lg:text-base"
            >
              <f.icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
              {f.title}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

function WhyUs() {
  return (
    <section aria-labelledby="kenapa-judul" className="bg-background py-14 lg:py-28">
      <Container className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div className="flex flex-col gap-8">
          <SectionHeading
            id="kenapa-judul"
            eyebrow="Kenapa LAVE STREAT"
            title={
              <>
                Dikerjakan tangan, <em className="accent-serif text-brand-700">bukan mesin</em>
              </>
            }
            description="Setiap pasang dicuci manual oleh teknisi kami dengan cairan yang cocok untuk bahannya."
          />
          <figure
            data-reveal
            className="relative flex h-80 items-end overflow-hidden rounded-3xl p-5 lg:h-110"
          >
            <LazyImage
              src={teknisiSrc}
              alt="Teknisi workshop Lave Streat tersenyum di depan rak sepatu"
              className="absolute inset-0 size-full object-cover"
            />
            <span className="absolute inset-0 photo-scrim" aria-hidden="true" />
            <figcaption className="relative flex w-full items-end justify-between gap-4 text-inverse-foreground">
              <span className="text-sm font-medium">Teknisi workshop Lave Streat</span>
              <span className="flex gap-4">
                {STATS.slice(1).map((s) => (
                  <span key={s.label} className="flex flex-col text-right">
                    <span className="text-h2">{s.value}</span>
                    <span className="text-xs text-inverse-muted-foreground">{s.short}</span>
                  </span>
                ))}
              </span>
            </figcaption>
          </figure>
        </div>
        <ol className="flex flex-col self-center">
          {FEATURES.map((f, i) => (
            <li
              key={f.title}
              data-reveal
              className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 border-b border-border py-6 first:pt-0 last:border-b-0 sm:grid-cols-[auto_minmax(0,14rem)_1fr] lg:py-8"
            >
              <span className="row-span-2 flex size-12 items-center justify-center rounded-full bg-card text-primary shadow-xs sm:row-span-1">
                <f.icon className="size-5.5" aria-hidden="true" />
              </span>
              <h3 className="self-center text-h3 text-brand-900 lg:text-h2">
                <span className="sr-only">{i + 1}. </span>
                {f.title}
              </h3>
              <p className="self-center text-sm text-muted-foreground lg:text-base">{f.text}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

/** Beranda portal pembeli PG-1 (Figma 84:3749 web, 86:3768 ponsel). */
export function HomePage() {
  return (
    <>
      <Hero />
      <FeatureStrip />
      <ServiceCatalog />
      <WhyUs />
      <HowItWorks />
      <BeforeAfterShowcase />
      <OrderCta />
      <StickyActionBar className="flex-row">
        <Link to="/lacak" className={buttonVariants({ variant: 'secondary', className: 'w-29' })}>
          <Search aria-hidden="true" />
          Lacak
        </Link>
        <Link to="/pesan" className={buttonVariants({ className: 'flex-1' })}>
          <Truck aria-hidden="true" />
          Pesan Sekarang
        </Link>
      </StickyActionBar>
    </>
  );
}
