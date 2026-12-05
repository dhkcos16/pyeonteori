import type { BrandCode, PromoType } from '@shared/types/deal';
import { BRAND_STYLE } from '../lib/brand';

export function BrandBadge({ brand }: { brand: BrandCode }) {
  const b = BRAND_STYLE[brand];
  return <span className="rounded px-1.5 py-0.5 text-[10px] font-extrabold" style={{ background: b.bg, color: b.color }}>{b.label}</span>;
}

export function PromoBadge({ promo }: { promo: PromoType }) {
  const cls = promo === '1+1' ? 'bg-toss-blue-light text-toss-blue-dark' : 'bg-amber-100 text-amber-700';
  return <span className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${cls}`}>{promo}</span>;
}
