import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';

import { cn } from '@/lib/utils';

const TONE = {
  primary: ['bg-primary text-primary-foreground hover:bg-primary-hover', 'bg-card text-primary'],
  light: ['bg-card text-brand-900 hover:bg-muted', 'bg-primary text-primary-foreground'],
  outline: [
    'border border-border bg-card text-brand-900 hover:bg-muted',
    'bg-accent text-accent-foreground',
  ],
  ghost: [
    'border border-inverse-foreground/40 text-inverse-foreground hover:bg-inverse-foreground/10',
    'bg-inverse-foreground text-brand-900',
  ],
};

/**
 * Tautan pil dengan panah dalam lingkaran di kanan (gaya tombol portal pembeli v1.3).
 * `tone`: primary (biru), light (putih, di atas foto), outline (di atas kartu), ghost (garis putih
 * di atas foto/navy). Props lain (`to`, `state`, `aria-label`) diteruskan ke `Link`.
 * @param {{ tone?: keyof typeof TONE, to: string, className?: string }} props
 */
export function ArrowLink({ tone = 'primary', className, children, ...props }) {
  const [pill, circle] = TONE[tone];
  return (
    <Link
      className={cn(
        'group inline-flex h-12 shrink-0 items-center justify-between gap-3 rounded-full py-1 pr-1 pl-5 text-base font-semibold whitespace-nowrap transition-[background-color,scale] outline-none active:scale-[0.98] focus-visible:focus-ring',
        pill,
        className,
      )}
      {...props}
    >
      {children}
      <span
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-full transition-transform duration-200 group-hover:rotate-45',
          circle,
        )}
        aria-hidden="true"
      >
        <ArrowUpRight className="size-5" />
      </span>
    </Link>
  );
}
