import { memo } from 'react';
import { Heart, Plus, Trophy } from 'lucide-react';
import type { DealItem } from '@shared/types/deal';
import { won } from '@shared/utils/format';
import type { BestPriceInfo } from '@shared/utils/price-calc';
import { haptic, logEvent } from '../lib/toss';
import { playSfx } from '../lib/sound';
import { CATEGORY_META } from '../lib/brand';
import { cn } from '../lib/utils';
import { useCartStore } from '../stores/useCartStore';
import { BrandBadge, PromoBadge } from './Badges';
import { QtyControl } from './QtyControl';
import { toast } from './Toast';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card } from './ui/card';

export const DealCard = memo(function DealCard({ deal, best }: { deal: DealItem; best?: BestPriceInfo }) {
  const sets = useCartStore((s) => s.items[deal.id]?.sets ?? 0);
  const fav = useCartStore((s) => s.favorites.includes(deal.id));
  const add = useCartStore((s) => s.add);
  const toggleFavorite = useCartStore((s) => s.toggleFavorite);

  return (
    <Card className="flex items-center gap-3 p-3">
      <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted text-xl" aria-hidden>
        {CATEGORY_META[deal.category].emoji}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1">
          <BrandBadge brand={deal.brand} />
          <PromoBadge promo={deal.promo} />
          {best && (
            <Badge variant="save"><Trophy />{best.peers >= 3 ? `${best.peers}사` : '타사'} 최저 -{won(best.cheaperBy)}</Badge>
          )}
        </div>
        <p className="mt-1.5 truncate text-sm font-medium">{deal.name}</p>
        <div className="mt-0.5 flex items-baseline gap-1.5">
          <span className="text-[15px] font-semibold tabular-nums">개당 {won(deal.unitPrice)}</span>
          <span className="text-xs text-muted-foreground line-through tabular-nums">{won(deal.originalPrice)}</span>
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2">
        <Button variant="ghost" size="icon-xs" aria-label={fav ? '찜 해제' : '찜하기'} aria-pressed={fav} onClick={() => toggleFavorite(deal.id)}
          className={cn(fav ? 'text-rose-500' : 'text-muted-foreground')}>
          <Heart className={cn(fav && 'fill-current')} />
        </Button>
        {sets > 0 ? (
          <QtyControl value={sets} onDec={() => add(deal.id, -1)} onInc={() => add(deal.id, 1)} />
        ) : (
          <Button variant="outline" size="xs"
            onClick={() => { add(deal.id, 1); haptic('tickWeak'); playSfx('add'); logEvent('cart_add', { id: deal.id, brand: deal.brand }); toast('장바구니에 1세트 담았어요'); }}>
            <Plus />담기
          </Button>
        )}
      </div>
    </Card>
  );
});
