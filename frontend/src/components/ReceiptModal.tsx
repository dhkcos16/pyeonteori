import { useState } from 'react';
import type { BrandCode } from '@shared/types/deal';
import { won } from '@shared/utils/format';
import type { CartTotals } from '@shared/utils/price-calc';
import { BRAND_STYLE, MEMBERSHIP_LABEL } from '../lib/brand';
import { Button } from './ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from './ui/sheet';
import { Separator } from './ui/separator';
import { buildShareDeepLink, haptic, logEvent, shareMessage } from '../lib/toss';
import type { MembershipType } from '@shared/types/deal';
import { toast } from './Toast';
import { playSfx } from '../lib/sound';

interface Props {
  month: string;
  totals: CartTotals;
  membership: MembershipType;
  brands: BrandCode[];
  onClose: () => void;
}

/** 공유용 '오늘 아낀 금액' 영수증. 사용자가 공유 버튼을 눌렀을 때만 열린다 (강제 노출 없음). */
export function ReceiptModal({ month, totals, membership, brands, onClose }: Props) {
  const m = Number(month.slice(5));
  const [sharing, setSharing] = useState(false);
  const share = async () => {
    setSharing(true);
    const r = await shareMessage(
      (link) =>
        `[편털이 ${m}월 편의점 영수증]\n정상가 ${won(totals.normalTotal)} → ${won(totals.finalPay)}\n${totals.totalQuantity}개 사고 ${won(totals.totalSaved)}(${totals.saveRate}%) 아꼈어요 🧾\n편의점 1+1·2+1 최저가 비교 👉 ${link}`,
      buildShareDeepLink(`receipt_${month}`),
    );
    setSharing(false);
    if (r === 'failed') return;
    haptic('success');
    playSfx('coin');
    logEvent('receipt_shared', { method: r, saved: totals.totalSaved, items: totals.totalQuantity });
    toast(r === 'copied' ? '영수증과 링크를 복사했어요' : '공유했어요');
  };

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent aria-describedby={undefined} className="bg-muted">
        <SheetTitle className="sr-only">절약 영수증</SheetTitle>
        <div className="mx-auto w-full max-w-[320px] rounded-xl border bg-card px-5 pt-6 pb-5 shadow-xs">
          <p className="text-center font-mono text-[10px] tracking-[0.2em] text-muted-foreground">PYEONTEORI RECEIPT</p>
          <p className="mt-2 text-center font-display text-[15px] font-bold">오늘 아낀 금액</p>
          <p className="mt-1 text-center font-display text-4xl font-extrabold tracking-tight text-save tabular-nums">{won(totals.totalSaved)}</p>
          <SheetDescription className="mt-1 text-center text-xs">정상가 대비 {totals.saveRate}% 절약</SheetDescription>
          <Separator className="my-4 bg-transparent border-t border-dashed" />
          <dl className="space-y-1.5 font-mono text-xs text-muted-foreground">
            <Row k="수령 개수" v={`${totals.totalQuantity}개`} />
            <Row k="정상가 합계" v={won(totals.normalTotal)} />
            <Row k="1+1·2+1 행사" v={`-${won(totals.promoDiscount)}`} />
            {membership !== 'NONE' && <Row k={`${MEMBERSHIP_LABEL[membership]} 멤버십(예상)`} v={`-${won(totals.membershipDiscount)}`} />}
          </dl>
          <Separator className="my-3 bg-transparent border-t border-dashed" />
          <dl className="font-mono"><Row k="결제 예상" v={won(totals.finalPay)} strong /></dl>
          <p className="mt-4 text-center text-[11px] text-muted-foreground">
            {brands.map((b) => BRAND_STYLE[b].label).join(' · ')} · {m}월 행사
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="lg" className="flex-1" onClick={onClose}>닫기</Button>
          <Button size="lg" className="flex-[2]" disabled={sharing} onClick={share}>{sharing ? '공유 중…' : '공유하기'}</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between ${strong ? 'text-sm font-semibold text-foreground' : ''}`}>
      <dt>{k}</dt><dd className="tabular-nums">{v}</dd>
    </div>
  );
}
