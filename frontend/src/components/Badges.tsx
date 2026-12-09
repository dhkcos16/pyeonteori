import type { BrandCode, PromoType } from '@shared/types/deal';
import { BRAND_STYLE } from '../lib/brand';
import { Badge } from './ui/badge';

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

export function PromoBadge({ promo }: { promo: PromoType }) {
  return <Badge variant={promo === '1+1' ? 'default' : 'secondary'} className="font-semibold tabular-nums">{promo}</Badge>;
}
