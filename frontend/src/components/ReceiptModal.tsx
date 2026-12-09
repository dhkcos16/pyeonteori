import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { BrandCode } from '@shared/types/deal';
import { won } from '@shared/utils/format';
import type { CartTotals } from '@shared/utils/price-calc';
import { BRAND_STYLE, MEMBERSHIP_LABEL } from '../lib/brand';
import { Button } from '@toss/tds-mobile';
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
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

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

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="절약 영수증" className="fixed inset-0 z-40 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div className="w-full max-w-[480px] rounded-t-3xl bg-grey-100 p-5 pb-[max(20px,env(safe-area-inset-bottom))] animate-fade-up" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-grey-200" />
        <div className="relative mx-auto max-w-[320px] rounded-2xl bg-white px-5 pt-6 pb-5 font-mono shadow-sm">
          <p className="text-center text-[11px] font-bold tracking-widest text-grey-500">PYEONTEORI RECEIPT</p>
          <p className="mt-1 text-center font-sans text-[17px] font-black">오늘 아낀 금액</p>
          <p className="mt-2 text-center font-sans text-[34px] font-black text-emerald-600">{won(totals.totalSaved)}</p>
          <p className="text-center font-sans text-[12px] font-bold text-grey-700">정상가 대비 {totals.saveRate}% 절약</p>
          <div className="my-4 border-t border-dashed border-grey-200" />
          <dl className="space-y-1.5 text-[12px] text-grey-700">
            <Row k="수령 개수" v={`${totals.totalQuantity}개`} />
            <Row k="정상가 합계" v={won(totals.normalTotal)} />
            <Row k="1+1·2+1 행사" v={`-${won(totals.promoDiscount)}`} />
            {membership !== 'NONE' && <Row k={`${MEMBERSHIP_LABEL[membership]} 멤버십(예상)`} v={`-${won(totals.membershipDiscount)}`} />}
          </dl>
          <div className="my-3 border-t border-dashed border-grey-200" />
          <Row k="결제 예상" v={won(totals.finalPay)} strong />
          <p className="mt-3 text-center font-sans text-[11px] text-grey-500">
            {brands.map((b) => BRAND_STYLE[b].label).join(' · ')} · {m}월 행사
          </p>
        </div>
        <div className="mt-4 flex gap-2">
          <button onClick={onClose} className="flex-1 rounded-2xl bg-white py-3.5 text-[14px] font-bold text-grey-700">닫기</button>
          <div className="flex-[2]"><Button size="large" display="block" loading={sharing} onClick={share}>공유하기</Button></div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between ${strong ? 'text-[14px] font-black text-grey-900' : ''}`}>
      <dt>{k}</dt><dd>{v}</dd>
    </div>
  );
}
