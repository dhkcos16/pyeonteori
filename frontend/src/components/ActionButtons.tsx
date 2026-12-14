import { Check, MapPin, Plus } from 'lucide-react';
import { cn } from '../lib/utils';
import { useCartStore } from '../stores/useCartStore';

/** 시안 비교용(개발 서버 ?btn=solid|soft|tile). 고른 뒤 하나만 남겨요. */
type BtnLook = 'solid' | 'soft' | 'tile';
const look: BtnLook = (() => {
  try {
    const v = new URLSearchParams(location.search).get('btn');
    if (v === 'soft' || v === 'tile') return v;
  } catch { /* noop */ }
  return 'solid';
})();

/** 목록 줄 오른쪽 '담기' 버튼. 담은 뒤에는 몇 세트 담았는지 보여 줘요. */
export function AddButton({ dealId, onAdd }: { dealId: string; onAdd: () => void }) {
  const sets = useCartStore((s) => s.items[dealId]?.sets ?? 0);
  const added = sets > 0;
  if (look === 'soft') {
    return (
      <button type="button" onClick={onAdd} aria-label={added ? `${sets}세트 담음, 한 세트 더` : '담기'}
        className={cn('relative grid size-10 shrink-0 place-items-center rounded-full shadow-md transition-transform active:scale-95',
          added ? 'bg-sale text-white' : 'bg-foreground text-background')}>
        <Plus className="size-5" strokeWidth={2.6} />
        {added && <span className="absolute -top-1 -right-1 min-w-[18px] rounded-full border-2 border-card bg-foreground px-1 text-[10px] leading-[14px] font-bold text-white tabular-nums">{sets}</span>}
      </button>
    );
  }
  if (look === 'tile') {
    return (
      <button type="button" onClick={onAdd}
        className={cn('flex h-10 shrink-0 items-center gap-1 rounded-xl border-2 px-3.5 text-sm font-bold transition-colors active:scale-95',
          added ? 'border-sale bg-sale-soft text-sale-strong' : 'border-sale bg-card text-sale')}>
        {added ? <><Check className="size-4" strokeWidth={3} />{sets}세트</> : <><Plus className="size-4" strokeWidth={3} />담기</>}
      </button>
    );
  }
  return (
    <button type="button" onClick={onAdd}
      className={cn('flex h-10 shrink-0 items-center gap-1 rounded-full px-4 text-sm font-bold shadow-[0_4px_12px_rgba(255,59,48,0.3)] transition-transform active:scale-95',
        added ? 'bg-sale-soft text-sale-strong shadow-none' : 'bg-sale text-white')}>
      {added ? <><Check className="size-4" strokeWidth={3} />{sets}세트</> : <><Plus className="size-4" strokeWidth={3} />담기</>}
    </button>
  );
}

/** 매장 카드의 '지도' 버튼 */
export function MapButton({ onClick, className }: { onClick: () => void; className?: string }) {
  if (look === 'soft') {
    return (
      <button type="button" onClick={onClick}
        className={cn('flex h-12 w-full items-center justify-center gap-1.5 rounded-xl bg-sale-soft text-[15px] font-bold text-sale-strong active:bg-sale/15', className)}>
        <MapPin className="size-5" strokeWidth={2.4} />지도에서 위치 보기
      </button>
    );
  }
  if (look === 'tile') {
    return (
      <button type="button" onClick={onClick}
        className={cn('flex size-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl bg-sale text-white shadow-[0_6px_16px_rgba(255,59,48,0.32)] active:scale-95', className)}>
        <MapPin className="size-6" strokeWidth={2.4} />
        <span className="text-xs font-bold">지도</span>
      </button>
    );
  }
  return (
    <button type="button" onClick={onClick}
      className={cn('flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-bold text-background shadow-md active:scale-95', className)}>
      <MapPin className="size-[18px]" strokeWidth={2.4} />지도 보기
    </button>
  );
}

export const mapButtonBelow = look === 'soft';
