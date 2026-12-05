import { won } from '@shared/utils/format';
import type { CartTotals } from '@shared/utils/price-calc';

/** 하단 고정 장바구니 바: 1세트 이상 담았을 때만 노출 */
export function SavingsBanner({ totals, onOpen }: { totals: CartTotals; onOpen: () => void }) {
  if (totals.totalSets === 0) return null;
  return (
    <div className="fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-grey-200 bg-white/95 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur">
      <button onClick={onOpen} className="flex w-full items-center justify-between rounded-2xl bg-toss-blue px-4 py-3.5 text-white shadow-md active:bg-toss-blue-dark">
        <span className="flex items-center gap-2">
          <span className="rounded-full bg-white px-2 py-0.5 text-[12px] font-black text-toss-blue">{totals.totalQuantity}개</span>
          <span className="text-[14px] font-bold">지금 {won(totals.totalSaved)} 아끼는 중</span>
        </span>
        <span className="text-[13px] font-bold">장바구니 보기 →</span>
      </button>
    </div>
  );
}
