import { memo, useState } from 'react';
import type { DealItem } from '@shared/types/deal';
import { won } from '@shared/utils/format';
import type { BestPriceInfo } from '@shared/utils/price-calc';
import { haptic, logEvent } from '../lib/toss';
import { CATEGORY_META } from '../lib/brand';
import { useCartStore } from '../stores/useCartStore';
import { BrandBadge, PromoBadge } from './Badges';
import { QtyControl } from './QtyControl';
import { toast } from './Toast';

export const DealCard = memo(function DealCard({ deal, best }: { deal: DealItem; best?: BestPriceInfo }) {
  const sets = useCartStore((s) => s.items[deal.id]?.sets ?? 0);
  const fav = useCartStore((s) => s.favorites.includes(deal.id));
  const add = useCartStore((s) => s.add);
  const toggleFavorite = useCartStore((s) => s.toggleFavorite);

  return (
    <div className="card flex items-center justify-between gap-3 p-3.5">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <Thumb deal={deal} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1">
            <BrandBadge brand={deal.brand} />
            <PromoBadge promo={deal.promo} />
            {best && (
              <span className="whitespace-nowrap rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                🏆 {best.peers >= 3 ? `${best.peers}사` : '타사'} 최저가 -{won(best.cheaperBy)}
              </span>
            )}
          </div>
          <p className="mt-1 truncate text-[14px] font-bold">{deal.name}</p>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="text-[14px] font-black text-toss-blue">개당 {won(deal.unitPrice)}</span>
            <span className="text-[11px] text-grey-500 line-through">{won(deal.originalPrice)}</span>
          </div>
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <button
          aria-label={fav ? '찜 해제' : '찜하기'}
          aria-pressed={fav}
          onClick={() => toggleFavorite(deal.id)}
          className={`text-[15px] leading-none ${fav ? 'text-rose-500' : 'text-grey-400'}`}
        >
          {fav ? '♥' : '♡'}
        </button>
        {sets > 0 ? (
          <QtyControl value={sets} onDec={() => add(deal.id, -1)} onInc={() => add(deal.id, 1)} />
        ) : (
          <button
            onClick={() => { add(deal.id, 1); haptic('tickWeak'); logEvent('cart_add', { id: deal.id, brand: deal.brand }); toast('장바구니에 1세트 담았어요'); }}
            className="rounded-xl bg-grey-100 px-3 py-2 text-[12px] font-bold active:bg-grey-200"
          >
            + 담기
          </button>
        )}
      </div>
    </div>
  );
});

/** 상품 이미지(2x 소스를 44px로 표시). 없거나 불러오지 못하면 카테고리 이모지 */
function Thumb({ deal }: { deal: DealItem }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-grey-100 text-xl" aria-hidden>
      {deal.image && !failed ? (
        <img src={deal.image} alt="" width={44} height={44} loading="lazy" decoding="async" className="h-11 w-11 object-cover" onError={() => setFailed(true)} />
      ) : (
        CATEGORY_META[deal.category].emoji
      )}
    </div>
  );
}
