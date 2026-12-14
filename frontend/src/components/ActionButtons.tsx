import { Check, MapPin, Plus } from 'lucide-react';
import { cn } from '../lib/utils';
import { useCartStore } from '../stores/useCartStore';

/** 목록 줄 오른쪽 '담기' 버튼: 빨강 테두리, 담은 뒤에는 몇 세트 담았는지 보여 줘요. */
export function AddButton({ dealId, onAdd }: { dealId: string; onAdd: () => void }) {
  const sets = useCartStore((s) => s.items[dealId]?.sets ?? 0);
  const added = sets > 0;
  return (
    <button type="button" onClick={onAdd} aria-label={added ? `${sets}세트 담음, 한 세트 더 담기` : '담기'}
      className={cn('flex h-10 shrink-0 items-center gap-1 rounded-xl border-2 border-sale px-3.5 text-sm font-bold transition-colors active:scale-95',
        added ? 'bg-sale-soft text-sale-strong' : 'bg-card text-sale')}>
      {added ? <><Check className="size-4" strokeWidth={3} />{sets}세트</> : <><Plus className="size-4" strokeWidth={3} />담기</>}
    </button>
  );
}

/** 매장 카드 오른쪽 위 '지도' 타일 */
export function MapButton({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label="지도에서 위치 보기"
      className={cn('flex size-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl bg-sale text-white shadow-[0_6px_16px_rgba(255,59,48,0.32)] active:scale-95', className)}>
      <MapPin className="size-6" strokeWidth={2.4} />
      <span className="text-xs font-bold">지도</span>
    </button>
  );
}
