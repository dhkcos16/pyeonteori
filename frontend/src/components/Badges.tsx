import type { BrandCode, PromoType } from '@shared/types/deal';
import { BRAND_STYLE } from '../lib/brand';
import { Badge } from './ui/badge';
import { cn } from '../lib/utils';

/** 편의점 구분: 로고 대신 이름 글자 + 색 점 */
export function BrandBadge({ brand }: { brand: BrandCode }) {
  const b = BRAND_STYLE[brand];
  return (
    <Badge variant="outline" className="font-semibold">
      <span className="size-1.5 rounded-full" style={{ background: b.color }} aria-hidden />
      {b.label}
    </Badge>
  );
}

export function PromoBadge({ promo, className }: { promo: PromoType; className?: string }) {
  return <Badge variant={promo === '1+1' ? 'sale' : 'secondary'} className={cn('font-bold tabular-nums', promo === '2+1' && 'bg-sale-soft text-sale-strong', className)}>{promo}</Badge>;
}
