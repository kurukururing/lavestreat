import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';

import featuredSrc from '@/assets/beranda/hero-sepatu.webp';
import suedeCleanSrc from '@/assets/beranda/suede-clean.webp';
import whiteCleanSrc from '@/assets/beranda/white-clean.webp';
import { Container } from '@/components/layout/PublicLayout';
import { LazyImage } from '@/components/ui/lazy-image';
import { SectionHeading } from '@/components/ui/section-heading';
import { CatalogError, Money } from '@/features/public/Money';
import { useCatalog } from '@/hooks/useCatalog';
import { cn } from '@/lib/utils';

// Keterangan singkat per layanan, disalin dari Figma Hi-fi (84:3942).
const DESC = {
  DEEP: 'Upper, midsole, outsole, insole, dan tali sepatu dicuci menyeluruh.',
  WHITE: 'Bodi dan midsole putih kembali cerah',
  SUEDE: 'Suede & nubuck dengan suede lotion',
  EASY: 'Pembersihan ringan upper dan midsole',
  MEDIUM: 'Bagian luar lebih bersih dan segar',
  LEATHER: 'Bahan kulit dengan leather lotion',
};

/** Tombol panah bulat ke form pesanan dengan layanan terpilih. */
function OrderLink({ code, name, inverse = false }) {
  return (
    <Link
      to="/pesan"
      state={{ service: code }}
      aria-label={`Pesan ${name}`}
      className={cn(
        'group flex size-12 shrink-0 items-center justify-center rounded-full outline-none focus-visible:focus-ring',
        inverse
          ? 'bg-card text-brand-900 hover:bg-accent'
          : 'bg-primary text-primary-foreground hover:bg-primary-hover',
      )}
    >
      <ArrowUpRight
        className="size-5 transition-transform duration-200 group-hover:rotate-45"
        aria-hidden="true"
      />
    </Link>
  );
}

/**
 * Kartu layanan berfoto (DESIGN v1.3). `featured`: kartu navy sorotan (Deep Clean, "Paling lengkap").
 */
function ServiceCard({ code, name, src, featured = false, priority = false }) {
  const { price } = useCatalog();
  return (
    <article
      data-reveal
      className={cn(
        'flex w-4/5 shrink-0 snap-start flex-col gap-2 rounded-3xl p-2 hover:-translate-y-0.5 hover:shadow-md md:w-auto',
        featured ? 'bg-inverse text-inverse-foreground' : 'bg-background',
      )}
    >
      <div className="relative">
        <LazyImage
          src={src}
          alt=""
          {...(priority && { loading: 'eager', fetchPriority: 'high' })}
          className="h-44 w-full rounded-2xl object-cover md:h-52 lg:h-60"
        />
        {featured && (
          <p className="absolute top-3 left-3 rounded-full bg-highlight px-3 py-1.5 text-xs font-medium text-brand-900">
            Paling lengkap
          </p>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 px-3 pt-2 pb-3">
        <h3 className={cn('text-h2', featured ? 'text-inverse-foreground' : 'text-brand-900')}>
          {name}
        </h3>
        <p
          className={cn(
            'flex-1 text-sm',
            featured ? 'text-inverse-muted-foreground' : 'text-muted-foreground',
          )}
        >
          {DESC[code]}
        </p>
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="flex flex-col">
            <span className="text-h2">
              <Money value={price(code)} />
            </span>
            <span
              className={cn(
                'text-xs',
                featured ? 'text-inverse-muted-foreground' : 'text-muted-foreground',
              )}
            >
              per pasang
            </span>
          </p>
          <OrderLink code={code} name={name} inverse={featured} />
        </div>
      </div>
    </article>
  );
}

/**
 * Daftar harga ringkas (Perawatan lain, Add-on, Produk perawatan). `order`: baris layanan menjadi
 * tautan ke form dengan layanan terpilih (seluruh baris bisa diklik, area sentuh ≥ 44 px).
 * @param {{ title: string, order?: boolean, rows: { code: string, name: string, note: string }[] }} props
 */
function PriceList({ title, rows, order = false, className }) {
  const { price } = useCatalog();
  return (
    <article data-reveal className={cn('rounded-3xl bg-background p-5 lg:p-6', className)}>
      <h3 className="text-h3 text-brand-900">{title}</h3>
      <dl className="mt-2">
        {rows.map((r) => (
          <div
            key={r.code}
            className={cn(
              'relative flex items-center justify-between gap-3 border-b border-border py-3 last:border-b-0 last:pb-0',
              order && 'group',
            )}
          >
            <dt className="min-w-0">
              {order ? (
                <Link
                  to="/pesan"
                  state={{ service: r.code }}
                  aria-label={`Pesan ${r.name}`}
                  className="block rounded-sm text-sm font-medium text-brand-900 outline-none group-hover:text-accent-foreground after:absolute after:inset-0 focus-visible:focus-ring"
                >
                  {r.name}
                </Link>
              ) : (
                <span className="block text-sm font-medium text-brand-900">{r.name}</span>
              )}
              <span className="block text-xs text-muted-foreground">{r.note}</span>
            </dt>
            <dd className="flex items-center gap-2 text-sm font-medium whitespace-nowrap text-brand-900">
              <Money value={price(r.code)} />
              {order && (
                <ArrowUpRight
                  className="size-4 text-accent-foreground transition-transform duration-200 group-hover:rotate-45"
                  aria-hidden="true"
                />
              )}
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

/**
 * Bagian "Layanan & tarif" (DESIGN v1.3), dipakai di Beranda (PG-1) dan Layanan (PG-7).
 * `priority`: katalog ada di atas lipatan (Layanan), foto sorotan jadi LCP dan dimuat langsung.
 */
export function ServiceCatalog({ priority = false }) {
  return (
    <section aria-labelledby="layanan-judul" className="bg-card py-14 lg:py-28">
      <Container className="flex flex-col gap-8 lg:gap-12">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <SectionHeading
            id="layanan-judul"
            eyebrow="Layanan & tarif"
            title="Pilih perawatan sesuai kondisi sepatu"
          />
          <p className="max-w-90 text-base text-muted-foreground">
            Harga per pasang, estimasi 1–4 hari. Ongkir dihitung sekali per pesanan.
          </p>
        </div>

        <CatalogError />
        {/* Ponsel: kartu digeser horizontal agar katalog tidak sepanjang tiga foto penuh. */}
        <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0 md:pb-0 lg:gap-6">
          <ServiceCard code="WHITE" name="White Clean" src={whiteCleanSrc} />
          <ServiceCard
            code="DEEP"
            name="Deep Clean"
            src={featuredSrc}
            featured
            priority={priority}
          />
          <ServiceCard code="SUEDE" name="Suede Clean" src={suedeCleanSrc} />
        </div>
        <div className="grid gap-4 md:grid-cols-3 lg:gap-6">
          <PriceList
            title="Perawatan lain"
            order
            rows={[
              { code: 'EASY', name: 'Easy Clean', note: DESC.EASY },
              { code: 'MEDIUM', name: 'Medium Clean', note: DESC.MEDIUM },
              { code: 'LEATHER', name: 'Leather Clean', note: DESC.LEATHER },
              { code: 'EXPRESS', name: 'Express Clean', note: 'Selesai 1 hari' },
              { code: 'BOOTS', name: 'Boots Clean', note: 'Sepatu boots' },
              { code: 'KIDS', name: 'Kids Shoes', note: 'Sepatu anak' },
            ]}
          />
          <PriceList
            title="Add-on (per pasang)"
            rows={[
              { code: 'UNYELLOWING', name: 'Unyellowing Treat', note: '+2 hari kerja' },
              {
                code: 'FASTTRACK',
                name: 'Fast Track',
                note: 'Estimasi 2 hari · tidak bisa digabung Express',
              },
            ]}
          />
          <PriceList
            title="Produk perawatan"
            rows={[
              { code: 'SHOE_CLEANER', name: 'Shoe Cleaner', note: 'Botol 100 ml' },
              { code: 'SHOE_REFRESHER', name: 'Shoe Refresher', note: 'Botol 100 ml' },
            ]}
          />
        </div>
      </Container>
    </section>
  );
}
