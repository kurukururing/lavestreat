import { cn } from '@/lib/utils';

/**
 * Label kecil bertitik di atas judul bagian portal pembeli (DESIGN v1.3, "• Layanan kami").
 * `tone="inverse"` untuk permukaan navy atau foto.
 */
function SectionLabel({ children, tone = 'default', className }) {
  return (
    <p
      className={cn(
        'inline-flex items-center gap-2 text-sm font-medium',
        tone === 'inverse' ? 'text-inverse-muted-foreground' : 'text-muted-foreground',
        className,
      )}
    >
      <span
        className={cn(
          'size-1.5 rounded-full',
          tone === 'inverse' ? 'bg-inverse-link' : 'bg-primary',
        )}
        aria-hidden="true"
      />
      {children}
    </p>
  );
}

/**
 * Judul bagian portal pembeli: label bertitik, judul (kata aksen lewat `<em className="accent-serif">`),
 * keterangan opsional. `align="center"` untuk bagian berpusat.
 * @param {{ eyebrow?: string, title: React.ReactNode, description?: React.ReactNode, id?: string,
 *   align?: 'start' | 'center' }} props
 */
function SectionHeading({ eyebrow, title, description, id, align = 'start', className }) {
  return (
    <div
      data-reveal
      className={cn(
        'flex flex-col gap-3',
        align === 'center' ? 'items-center text-center' : 'items-start',
        className,
      )}
    >
      {eyebrow && <SectionLabel>{eyebrow}</SectionLabel>}
      <h2 id={id} className="max-w-160 text-brand-900 text-h1-lg lg:text-h1-xl">
        {title}
      </h2>
      {description && <p className="max-w-140 text-base text-muted-foreground">{description}</p>}
    </div>
  );
}

export { SectionHeading, SectionLabel };
