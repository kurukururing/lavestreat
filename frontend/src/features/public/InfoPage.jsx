import { Link } from 'react-router';

import { Container } from '@/components/layout/PublicLayout';
import { SectionHeading } from '@/components/ui/section-heading';
import { cn } from '@/lib/utils';

/**
 * Hero halaman informasi PG-7 sampai PG-10 (DESIGN v1.3): kartu foto lebar dengan breadcrumb, label,
 * judul, dan keterangan putih di kiri bawah, serta 2–3 fakta di bawah garis.
 * @param {{ label: string, title: React.ReactNode, description: string,
 *   image: { src: string, alt: string }, facts: { value: React.ReactNode, label: string }[] }} props
 */
export function PageHero({ label, title, description, image, facts }) {
  return (
    <section aria-labelledby="halaman-judul" className="bg-card pt-2 lg:pt-4">
      <Container>
        <div className="relative isolate flex min-h-120 items-end overflow-hidden rounded-3xl bg-inverse lg:min-h-130">
          <img
            src={image.src}
            alt={image.alt}
            fetchPriority="high"
            className="absolute inset-0 -z-10 size-full object-cover"
          />
          <span className="absolute inset-0 -z-10 hero-scrim" aria-hidden="true" />
          <div className="flex w-full flex-col gap-4 p-5 lg:p-12">
            <nav aria-label="Breadcrumb">
              <ol className="flex items-center gap-1.5 text-xs font-medium text-inverse-muted-foreground">
                <li>
                  <Link
                    to="/"
                    className="-my-3.5 inline-flex min-h-11 items-center rounded-sm hover:text-inverse-foreground focus-visible:focus-ring"
                  >
                    Beranda
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page">{label}</li>
              </ol>
            </nav>
            <h1
              id="halaman-judul"
              className="max-w-180 text-h1-lg text-inverse-foreground lg:text-display-lg"
            >
              {title}
            </h1>
            <p className="max-w-140 text-base text-inverse-muted-foreground">{description}</p>
            <dl className="mt-2 grid grid-cols-2 gap-4 border-t border-inverse-foreground/20 pt-5 sm:flex sm:gap-x-10">
              {facts.map((f) => (
                <div key={f.label} className="flex flex-col-reverse">
                  <dt className="text-xs text-inverse-muted-foreground">{f.label}</dt>
                  <dd className="text-h3 text-inverse-foreground lg:text-h2">{f.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </Container>
    </section>
  );
}

/**
 * Bagian berjudul halaman informasi (DESIGN v1.3).
 * @param {{ id: string, eyebrow: string, title: string, description?: string }} props
 */
export function InfoSection({ id, eyebrow, title, description, className, children }) {
  return (
    <section aria-labelledby={id} className={cn('py-14 lg:py-24', className)}>
      <Container className="flex flex-col gap-8 lg:gap-12">
        <SectionHeading
          id={id}
          eyebrow={eyebrow}
          title={title}
          description={description}
          className="lg:max-w-200 [&>p:last-child]:lg:max-w-180"
        />
        {children}
      </Container>
    </section>
  );
}

/** Kartu ikon bulat + judul + teks (DESIGN v1.3). `children` tampil di bawah teks. */
export function IconCard({ icon: Icon, eyebrow, title, text, className, children }) {
  return (
    <li
      data-reveal
      className={cn(
        'flex flex-col items-start gap-3 rounded-3xl border border-border bg-card p-5 lg:p-7',
        className,
      )}
    >
      <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <Icon className="size-5.5" aria-hidden="true" />
      </span>
      {eyebrow && <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>}
      <h3 className="text-h2 text-brand-900">{title}</h3>
      <p className="flex-1 text-sm text-muted-foreground">{text}</p>
      {children}
    </li>
  );
}
