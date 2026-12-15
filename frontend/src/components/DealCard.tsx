import { memo } from 'react';
import { Heart, Minus, Plus } from 'lucide-react';
import type { DealItem } from '@shared/types/deal';
import { won } from '@shared/utils/format';
import type { BestPriceInfo } from '@shared/utils/price-calc';
import { BRAND_STYLE } from '../lib/brand';
import { haptic, logEvent } from '../lib/toss';
import { playSfx } from '../lib/sound';
import { ProductArt } from './ProductArt';
import { cn } from '../lib/utils';
import { CART } from '../lib/cart-look';
import { useCartStore } from '../stores/useCartStore';
import { PromoBadge } from './Badges';
import { toast } from './Toast';
import { Badge } from './ui/badge';

/** 2열 그리드용 상품 카드: 큰 그림 + 할인율 강조 */
export const DealCard = memo(function DealCard({ deal, best }: { deal: DealItem; best?: BestPriceInfo }) {
  const sets = useCartStore((s) => s.items[deal.id]?.sets ?? 0);
  const fav = useCartStore((s) => s.favorites.includes(deal.id));
  const add = useCartStore((s) => s.add);
  const toggleFavorite = useCartStore((s) => s.toggleFavorite);
  const brand = BRAND_STYLE[deal.brand];
  const addOne = () => { add(deal.id, 1); haptic('tickWeak'); playSfx('add'); logEvent('cart_add', { id: deal.id, brand: deal.brand }); toast(CART.added); };

  return (
    <article className="min-w-0">
      <div className="relative">
        <ProductArt name={deal.name} category={deal.category} className="aspect-square size-auto w-full rounded-2xl" artClassName="size-[46%]" />
        <PromoBadge promo={deal.promo} className={cn('absolute top-2 left-2 rounded-lg px-2 py-1 text-xs', deal.promo === '2+1' && 'bg-white shadow-xs')} />
        <button type="button" aria-label={fav ? '찜 해제' : '찜하기'} aria-pressed={fav} onClick={() => toggleFavorite(deal.id)}
          className={cn('absolute top-1.5 right-1.5 rounded-full p-1.5', fav ? 'text-rose-500' : 'text-foreground/35')}>
          <Heart className={cn('size-[18px]', fav && 'fill-current')} />
        </button>
        {sets > 0 ? (
          <div className="absolute inset-x-2 bottom-2 flex h-9 items-center justify-between rounded-full bg-foreground px-1 text-background shadow-lg">
            <button type="button" aria-label="한 세트 빼기" onClick={() => add(deal.id, -1)} className="grid size-7 place-items-center rounded-full active:bg-white/15"><Minus className="size-4" /></button>
            <span className="text-[13px] font-semibold tabular-nums">{sets}세트</span>
            <button type="button" aria-label="한 세트 더" onClick={() => add(deal.id, 1)} className="grid size-7 place-items-center rounded-full active:bg-white/15"><Plus className="size-4" /></button>
          </div>
        ) : (
          <button type="button" aria-label={`${deal.name} 담기`} onClick={addOne}
            className="absolute right-2 bottom-2 grid size-9 place-items-center rounded-full bg-foreground text-background shadow-lg active:scale-95">
            <Plus className="size-[18px]" strokeWidth={2.6} />
          </button>
        )}
      </div>
      <div className="px-0.5 pt-2">
        <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <span className="size-1.5 rounded-full" style={{ background: brand.color }} aria-hidden />{brand.label}
        </p>
        <p className="mt-0.5 line-clamp-2 text-sm leading-[1.3] font-medium break-all">{deal.name}</p>
        <p className="mt-1 flex items-baseline gap-1 tabular-nums">
          <b className="text-[16px] text-sale">{deal.discountRate}%</b>
          <b className="text-[16px]">{won(deal.unitPrice)}</b>
        </p>
        <p className="text-[11px] text-muted-foreground tabular-nums">개당 · <s>{won(deal.originalPrice)}</s></p>
        {best && <Badge variant="save" className="mt-1 font-bold">{best.peers >= 3 ? `${best.peers}사` : '타사'} 최저 -{won(best.cheaperBy)}</Badge>}
      </div>
    </article>
  );
});
