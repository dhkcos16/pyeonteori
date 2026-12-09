import { useMemo, useState } from 'react';
import type { BrandCode, MembershipType } from '@shared/types/deal';
import { won } from '@shared/utils/format';
import { calcSets } from '@shared/utils/price-calc';
import { AdBanner } from '../components/AdBanner';
import { BrandBadge } from '../components/Badges';
import { QtyControl } from '../components/QtyControl';
import { ReceiptModal } from '../components/ReceiptModal';
import { playSfx } from '../lib/sound';
import { BRAND_ORDER, BRAND_STYLE, MEMBERSHIP_LABEL } from '../lib/brand';
import type { DealIndex } from '../lib/data';
import { useCartTotals } from '../lib/useCartTotals';
import { useCartStore } from '../stores/useCartStore';

const MEMBERSHIPS: MembershipType[] = ['NONE', 'SKT', 'KT', 'LGU'];

export function CartSheet({ index, onBrowse }: { index: DealIndex; onBrowse: () => void }) {
  const { lines, totals, membership } = useCartTotals(index);
  const { add, setChecked, setMembership, clear } = useCartStore.getState();
  const [receiptOpen, setReceiptOpen] = useState(false);

  const byBrand = useMemo(() => {
    const m = new Map<BrandCode, typeof lines>();
    for (const l of lines) m.set(l.deal.brand, [...(m.get(l.deal.brand) ?? []), l]);
    return BRAND_ORDER.filter((b) => m.has(b)).map((b) => [b, m.get(b)!] as const);
  }, [lines]);

  const checkedCount = lines.filter((l) => l.cart.checked).length;

  return (
    <section className="space-y-4 animate-fade-up">
      <AdBanner />
      <div className="card space-y-2.5 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[14px] font-bold">통신사 멤버십 중복 할인</h3>
          <span className="text-[11px] font-semibold text-toss-blue">1,000원당 100원 예상</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="통신사">
          {MEMBERSHIPS.map((m) => (
            <button key={m} role="radio" aria-checked={membership === m} onClick={() => setMembership(m)}
              className={`rounded-xl border py-2 text-[12px] font-semibold ${membership === m ? 'border-grey-900 bg-grey-900 font-bold text-white' : 'border-grey-200 bg-grey-100 text-grey-700'}`}>
              {MEMBERSHIP_LABEL[m]}
            </button>
          ))}
        </div>
      </div>

      {lines.length === 0 ? (
        <div className="card space-y-2 p-8 text-center">
          <p className="text-3xl">🛒</p>
          <p className="text-[14px] font-bold">장바구니가 비어 있어요</p>
          <p className="text-[12px] text-grey-500">행사 상품을 담으면 총 절약 금액과 통신사 할인까지 계산해 드려요</p>
          <button onClick={onBrowse} className="mt-2 rounded-xl bg-toss-blue px-4 py-2.5 text-[13px] font-bold text-white">행사 상품 보러 가기</button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between px-1">
            <span className="text-[12px] font-semibold text-grey-700">매대 체크리스트 · {checkedCount}/{lines.length} 담음</span>
            <button onClick={clear} className="text-[11px] font-semibold text-grey-500 underline">전체 비우기</button>
          </div>
          {byBrand.map(([brand, group]) => (
            <div key={brand} className="card p-3.5">
              <p className="mb-1 text-[13px] font-extrabold" style={{ color: BRAND_STYLE[brand].color }}>{BRAND_STYLE[brand].label}에서 살 것</p>
              <ul>
                {group.map(({ deal, cart }) => {
                  const c = calcSets(deal.originalPrice, deal.promo, cart.sets);
                  return (
                    <li key={deal.id} className="flex items-center justify-between gap-2.5 border-b border-grey-100 py-2.5 last:border-0">
                      <label className="flex min-w-0 cursor-pointer items-center gap-2.5">
                        <input type="checkbox" checked={cart.checked} onChange={(e) => setChecked(deal.id, e.target.checked)} className="h-5 w-5 shrink-0 accent-toss-blue" />
                        <span className="min-w-0">
                          <span className="flex items-center gap-1 text-[10px] font-bold text-toss-blue">
                            <BrandBadge brand={deal.brand} /> {deal.promo} · {c.quantity}개 수령
                          </span>
                          <span className={`mt-0.5 block truncate text-[13px] font-bold ${cart.checked ? 'line-through opacity-50' : ''}`}>{deal.name}</span>
                          <span className="block text-[12px] font-extrabold">{won(c.payTotal)} <span className="font-medium text-grey-500 line-through">{won(c.normalTotal)}</span></span>
                        </span>
                      </label>
                      <QtyControl tone="grey" value={cart.sets} onDec={() => add(deal.id, -1)} onInc={() => add(deal.id, 1)} />
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          <div className="card space-y-3 border border-grey-200 p-5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-bold">예상 결제 영수증</span>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-600">총 {totals.saveRate}% 절약</span>
            </div>
            <dl className="space-y-1.5 border-t border-dashed border-grey-200 pt-2 text-[13px]">
              <div className="flex justify-between text-grey-700"><dt>정상가 합계</dt><dd>{won(totals.normalTotal)}</dd></div>
              <div className="flex justify-between font-semibold text-toss-blue"><dt>1+1 · 2+1 행사 할인</dt><dd>-{won(totals.promoDiscount)}</dd></div>
              <div className="flex justify-between font-semibold text-indigo-600"><dt>통신사 예상 할인</dt><dd>-{won(totals.membershipDiscount)}</dd></div>
            </dl>
            <div className="flex items-end justify-between border-t border-grey-200 pt-3">
              <div>
                <p className="text-[11px] text-grey-500">최종 예상 결제액</p>
                <p className="text-[22px] leading-tight font-black">{won(totals.finalPay)}</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-grey-500">총 절약 금액</p>
                <p className="text-[16px] font-extrabold text-emerald-600">{won(totals.totalSaved)}</p>
              </div>
            </div>
            <p className="text-[10px] leading-relaxed text-grey-500">
              ※ 통신사 할인은 예상치예요. 실제 할인은 편의점·멤버십 등급·행사 상품 중복 적용 여부에 따라 다르거나 적용되지 않을 수 있어요.
            </p>
            <button onClick={() => { playSfx('receipt'); setReceiptOpen(true); }} className="w-full rounded-2xl bg-toss-blue py-3.5 text-[14px] font-bold text-white active:bg-toss-blue-dark">
              🧾 오늘 아낀 금액 영수증 공유하기
            </button>
          </div>
        </>
      )}

      {receiptOpen && (
        <ReceiptModal
          month={index.dataset.month}
          totals={totals}
          membership={membership}
          brands={byBrand.map(([b]) => b)}
          onClose={() => setReceiptOpen(false)}
        />
      )}
    </section>
  );
}
