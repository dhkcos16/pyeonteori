import { ArrowRight } from 'lucide-react';
import { won } from '@shared/utils/format';
import type { CartTotals } from '@shared/utils/price-calc';
import { Button } from './ui/button';

/** 하단 고정 장바구니 바: 1세트 이상 담았을 때만 노출 */
export function SavingsBanner({ totals, onOpen }: { totals: CartTotals; onOpen: () => void }) {
  if (totals.totalSets === 0) return null;
  return (
    <div className="fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t bg-background/90 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur">
      <Button size="lg" onClick={onOpen} className="w-full justify-between">
        <span className="flex items-center gap-2">
          <span className="rounded-md bg-primary-foreground/15 px-1.5 py-0.5 text-xs tabular-nums">{totals.totalQuantity}개</span>
          <span>지금 <span className="font-semibold text-emerald-300 tabular-nums">{won(totals.totalSaved)}</span> 아끼는 중</span>
        </span>
        <span className="flex items-center gap-1 text-[13px] text-primary-foreground/80">장바구니<ArrowRight /></span>
      </Button>
    </div>
  );
}
