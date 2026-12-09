import { useMemo, useState } from 'react';
import type { BrandCode, MembershipType } from '@shared/types/deal';
import { won } from '@shared/utils/format';
import { calcSets } from '@shared/utils/price-calc';
import { AdBanner } from '../components/AdBanner';
import { PromoBadge } from '../components/Badges';
import { QtyControl } from '../components/QtyControl';
import { ReceiptModal } from '../components/ReceiptModal';
import { playSfx } from '../lib/sound';
import { BRAND_ORDER, BRAND_STYLE, MEMBERSHIP_LABEL } from '../lib/brand';
import type { DealIndex } from '../lib/data';
import { useCartTotals } from '../lib/useCartTotals';
import { useCartStore } from '../stores/useCartStore';
import { Receipt, ShoppingCart } from 'lucide-react';
import { cn } from '../lib/utils';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Separator } from '../components/ui/separator';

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
    <section className="space-y-3 animate-fade-up">
      <AdBanner />
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-sm">통신사 멤버십 할인</CardTitle>
          <CardDescription className="text-xs">1,000원당 100원 예상</CardDescription>
        </CardHeader>
        <CardContent className="pt-3">
          <div className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-[3px]" role="radiogroup" aria-label="통신사">
            {MEMBERSHIPS.map((m) => (
              <button key={m} role="radio" aria-checked={membership === m} onClick={() => setMembership(m)}
                className={cn('h-8 rounded-md text-xs font-medium transition-colors', membership === m ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground')}>
                {MEMBERSHIP_LABEL[m]}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {lines.length === 0 ? (
        <Card className="flex flex-col items-center gap-1.5 p-8 text-center">
          <ShoppingCart className="size-7 text-muted-foreground" />
          <p className="mt-1 text-sm font-semibold">장바구니가 비어 있어요</p>
          <p className="text-xs text-muted-foreground">행사 상품을 담으면 총 절약 금액과 통신사 할인까지 계산해 드려요</p>
          <Button onClick={onBrowse} className="mt-3">행사 상품 보러 가기</Button>
        </Card>
      ) : (
        <>
          <div className="flex items-center justify-between px-0.5 pt-1">
            <span className="text-[13px] font-medium">매대 체크리스트 <span className="text-muted-foreground tabular-nums">{checkedCount}/{lines.length}</span></span>
            <Button variant="ghost" size="xs" onClick={clear} className="text-muted-foreground">전체 비우기</Button>
          </div>
          {byBrand.map(([brand, group]) => (
            <Card key={brand}>
              <CardHeader className="flex-row items-center gap-2 pb-1">
                <span className="size-2 rounded-full" style={{ background: BRAND_STYLE[brand].color }} aria-hidden />
                <CardTitle className="text-sm">{BRAND_STYLE[brand].label}에서 살 것</CardTitle>
              </CardHeader>
              <ul className="px-4 pb-1">
                {group.map(({ deal, cart }) => {
                  const c = calcSets(deal.originalPrice, deal.promo, cart.sets);
                  return (
                    <li key={deal.id} className="flex items-center justify-between gap-3 border-b py-3 last:border-0">
                      <label className="flex min-w-0 cursor-pointer items-center gap-3">
                        <input type="checkbox" checked={cart.checked} onChange={(e) => setChecked(deal.id, e.target.checked)} className="size-[18px] shrink-0 accent-neutral-900" />
                        <span className="min-w-0">
                          <span className={cn('block truncate text-sm font-medium', cart.checked && 'text-muted-foreground line-through')}>{deal.name}</span>
                          <span className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                            <PromoBadge promo={deal.promo} />
                            <span className="tabular-nums">{c.quantity}개</span>
                            <span className="font-semibold text-foreground tabular-nums">{won(c.payTotal)}</span>
                            <span className="line-through tabular-nums">{won(c.normalTotal)}</span>
                          </span>
                        </span>
                      </label>
                      <QtyControl value={cart.sets} onDec={() => add(deal.id, -1)} onInc={() => add(deal.id, 1)} />
                    </li>
                  );
                })}
              </ul>
            </Card>
          ))}

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-sm">예상 결제</CardTitle>
              <Badge variant="save">총 {totals.saveRate}% 절약</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <dl className="space-y-2 text-[13px]">
                <div className="flex justify-between text-muted-foreground"><dt>정상가 합계</dt><dd className="tabular-nums">{won(totals.normalTotal)}</dd></div>
                <div className="flex justify-between"><dt>1+1 · 2+1 행사 할인</dt><dd className="tabular-nums">-{won(totals.promoDiscount)}</dd></div>
                <div className="flex justify-between"><dt>통신사 예상 할인</dt><dd className="tabular-nums">-{won(totals.membershipDiscount)}</dd></div>
              </dl>
              <Separator />
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">최종 예상 결제액</p>
                  <p className="font-display text-2xl font-extrabold tracking-tight tabular-nums">{won(totals.finalPay)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">총 절약</p>
                  <p className="font-display text-lg font-extrabold text-save tabular-nums">{won(totals.totalSaved)}</p>
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                통신사 할인은 예상치예요. 실제 할인은 편의점·멤버십 등급·행사 상품 중복 적용 여부에 따라 다르거나 적용되지 않을 수 있어요.
              </p>
              <Button size="lg" className="w-full" onClick={() => { playSfx('receipt'); setReceiptOpen(true); }}>
                <Receipt />오늘 아낀 금액 영수증 공유하기
              </Button>
            </CardContent>
          </Card>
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
