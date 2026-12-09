import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@toss/tds-mobile';
import { won } from '@shared/utils/format';
import { calcSets } from '@shared/utils/price-calc';
import { PromoBadge } from '../components/Badges';
import { toast } from '../components/Toast';
import { BRAND_STYLE } from '../lib/brand';
import { config } from '../lib/config';
import type { DealIndex } from '../lib/data';
import { RewardedAd, logEvent } from '../lib/toss';
import { useCartStore } from '../stores/useCartStore';
import { playSfx } from '../lib/sound';
import { BriefingPlayer } from '../components/BriefingPlayer';

export function HoneyTopTab({ index }: { index: DealIndex }) {
  const add = useCartStore((s) => s.add);
  const [unlocked, setUnlocked] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const month = Number(index.dataset.month.slice(5));

  // 가성비 TOP: 1+1 꿀템 우선, 한 세트당 아끼는 금액(=정상가 1개) 큰 순
  const honey = useMemo(
    () =>
      index.dataset.items
        .filter((d) => d.promo === '1+1' && d.isHoneyPick)
        .sort((a, b) => calcSets(b.originalPrice, b.promo, 1).promoSaving - calcSets(a.originalPrice, a.promo, 1).promoSaving),
    [index],
  );
  const locked = config.ENABLE_IN_APP_ADS && !unlocked;
  const visible = locked ? honey.slice(0, config.HONEY_FREE_COUNT) : honey;

  const addOne = (id: string) => { add(id, 1); playSfx('add'); logEvent('cart_add', { id, from: 'honey' }); toast('장바구니에 담았어요'); };
  const ad = useRef<RewardedAd | null>(null);
  useEffect(() => {
    if (!config.ENABLE_IN_APP_ADS) return;
    ad.current = new RewardedAd();
    ad.current.preload();
    return () => ad.current?.dispose();
  }, []);
  const [busy, setBusy] = useState(false);
  const unlock = async () => {
    setBusy(true);
    const r = (await ad.current?.show()) ?? 'free';
    setBusy(false);
    if (r === 'skipped') { toast('광고를 끝까지 보면 열려요'); return; }
    setUnlocked(true);
    logEvent('honey_unlock', { via: r });
  };

  return (
    <section className="space-y-4 animate-fade-up">
      <BriefingPlayer month={index.dataset.month} />
      <div className="rounded-2xl bg-gradient-to-r from-toss-blue-light to-indigo-50 p-4">
        <p className="text-[13px] font-extrabold text-toss-blue-dark">🏆 같은 상품, 어디가 제일 쌀까?</p>
        <p className="mt-0.5 text-[12px] text-grey-700">CU·GS25·세븐일레븐·이마트24에서 동시에 행사 중인 상품의 개당 실질가를 비교해요</p>
      </div>

      {index.compareGroups.length === 0 && (
        <div className="card p-6 text-center text-[13px] text-grey-500">이번 달은 여러 편의점이 겹치는 행사 상품이 없어요</div>
      )}

      {index.compareGroups.slice(0, showAll ? undefined : 5).map((group) => {
        const best = group[0];
        const diff = group[group.length - 1].unitPrice - best.unitPrice;
        return (
          <div key={best.normalizedKey} className="card space-y-2.5 p-4">
            <div className="flex items-start justify-between gap-2">
              <span className="text-[14px] font-extrabold">{best.name}</span>
              {diff > 0 ? (
                <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">{BRAND_STYLE[best.brand].label} 최저 (개당 -{won(diff)})</span>
              ) : (
                <span className="shrink-0 rounded-full bg-grey-100 px-2 py-0.5 text-[11px] font-bold text-grey-700">가격 동일</span>
              )}
            </div>
            <ul className="space-y-1.5">
              {group.map((item, i) => {
                const win = i === 0 && diff > 0;
                return (
                  <li key={item.id} className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${win ? 'border-toss-blue bg-[#F8FBFF]' : 'border-grey-200 bg-grey-50'}`}>
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="w-[4.5rem] shrink-0 truncate text-[12px] font-extrabold" style={{ color: BRAND_STYLE[item.brand].color }}>{BRAND_STYLE[item.brand].label}</span>
                      <PromoBadge promo={item.promo} />
                      <span className={`ml-1 text-[14px] font-black whitespace-nowrap ${win ? 'text-toss-blue' : 'text-grey-700'}`}>개당 {won(item.unitPrice)}</span>
                    </div>
                    <button onClick={() => addOne(item.id)}
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-[11px] font-bold ${win ? 'bg-toss-blue text-white' : 'bg-grey-200 text-grey-700'}`}>
                      담기
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      {!showAll && index.compareGroups.length > 5 && (
        <button onClick={() => setShowAll(true)} className="w-full rounded-xl bg-white py-3 text-[13px] font-bold text-grey-700">
          비교 상품 {index.compareGroups.length - 5}개 더 보기
        </button>
      )}

      <div className="card space-y-3 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-extrabold">🔥 {month}월 1+1 가성비 꿀템 TOP</h3>
          {locked && <span className="rounded-md bg-toss-blue-light px-2 py-0.5 text-[11px] font-bold text-toss-blue">무료 {visible.length} / {honey.length}</span>}
        </div>
        <ol className="space-y-0">
          {visible.map((d, i) => (
            <li key={d.id} className="flex items-center justify-between gap-2 border-b border-grey-100 py-2.5 last:border-0">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-toss-blue-light text-[11px] font-black text-toss-blue">{i + 1}</span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold">{d.name}</p>
                  <p className="truncate text-[11px] text-grey-500">
                    <span className="font-bold" style={{ color: BRAND_STYLE[d.brand].color }}>{BRAND_STYLE[d.brand].label}</span> · 개당 {won(d.unitPrice)} · 1세트에 {won(d.originalPrice)} 이득
                  </p>
                </div>
              </div>
              <button onClick={() => addOne(d.id)} className="shrink-0 rounded-lg bg-grey-100 px-2.5 py-1.5 text-[11px] font-bold">+ 담기</button>
            </li>
          ))}
        </ol>
        {locked && (
          <Button display="block" variant="weak" loading={busy} onClick={unlock}>
            광고 보고 숨은 1+1 꿀템 전체 보기
          </Button>
        )}
      </div>
    </section>
  );
}
