import { useEffect, useMemo, useRef, useState } from 'react';
import { won } from '@shared/utils/format';
import { calcSets } from '@shared/utils/price-calc';
import { PromoBadge } from '../components/Badges';
import { toast } from '../components/Toast';
import { BRAND_STYLE } from '../lib/brand';
import { config } from '../lib/config';
import type { DealIndex } from '../lib/data';
import { RewardedAd, logEvent, type AdState } from '../lib/toss';
import { AddButton } from '../components/ActionButtons';
import { ShareHoneyButton } from '../components/ShareAppButton';
import { CART } from '../lib/cart-look';
import { useCartStore } from '../stores/useCartStore';
import { playSfx } from '../lib/sound';
import { ProductArt } from '../components/ProductArt';
import { Flame, Gift, RefreshCw, Trophy } from 'lucide-react';
import { msUntilKstMidnight } from '@shared/utils/daily-honey';
import { cn } from '../lib/utils';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';

export function HoneyTopTab({ index }: { index: DealIndex }) {
  const add = useCartStore((s) => s.add);
  const day = index.honeyDay;
  // 오늘 한 번 광고로 열면, 오늘 안에는 다시 들어와도 열려 있어요(내일은 새 꿀템이라 다시 잠겨요)
  const [unlocked, setUnlocked] = useState(() => readUnlockedDay() === day);
  useEffect(() => setUnlocked(readUnlockedDay() === day), [day]);
  const [showAll, setShowAll] = useState(false);
  const [, d1, d2] = day.split('-').map(Number);
  const left = useCountdown();

  // 오늘의 꿀템 20: 날짜마다 바뀌어요. 한 세트당 아끼는 금액(=정상가 1개) 큰 순
  const honey = useMemo(
    () => [...index.honey].sort((a, b) => calcSets(b.originalPrice, b.promo, 1).promoSaving - calcSets(a.originalPrice, a.promo, 1).promoSaving),
    [index],
  );
  useEffect(() => { logEvent('honey_view', { day }); }, [day]);
  // 광고를 쓸 수 없으면(제한·정지·오류) 잠그지 않고 처음부터 다 보여줘요.
  const [adState, setAdState] = useState<AdState>('idle');
  const locked = config.ENABLE_IN_APP_ADS && !unlocked && adState !== 'unavailable';
  const visible = locked ? honey.slice(0, config.HONEY_FREE_COUNT) : honey;

  const addOne = (id: string) => { add(id, 1); playSfx('add'); logEvent('cart_add', { id, from: 'honey' }); toast(CART.added); };
  const ad = useRef<RewardedAd | null>(null);
  useEffect(() => {
    if (!config.ENABLE_IN_APP_ADS) return;
    const rewarded = new RewardedAd();
    ad.current = rewarded;
    const off = rewarded.subscribe(setAdState);
    rewarded.preload();
    return () => {
      off();
      rewarded.dispose();
    };
  }, []);
  const [busy, setBusy] = useState(false);
  const unlock = async () => {
    setBusy(true);
    const r = (await ad.current?.show()) ?? 'free';
    setBusy(false);
    if (r === 'skipped') { toast('광고를 끝까지 보면 열려요'); return; }
    setUnlocked(true);
    saveUnlockedDay(day);
    logEvent('honey_unlock', { via: r, day });
  };

  return (
    <section className="space-y-3 animate-fade-up">

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-1.5"><Flame className="size-4 text-orange-500" />오늘의 1+1 꿀템 {honey.length}</CardTitle>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
              <RefreshCw className="size-3 shrink-0" aria-hidden />
              <span>{d1}월 {d2}일 · 내일 새 꿀템까지 <span className="font-semibold text-sale tabular-nums">{left}</span></span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {locked && <Badge variant="secondary">무료 {visible.length} / {honey.length}</Badge>}
            <ShareHoneyButton dataset={index.dataset} />
          </div>
        </CardHeader>
        <CardContent className="pt-2">
          <ol>
            {visible.map((d, i) => (
              <li key={d.id} className="flex items-center justify-between gap-3 border-b py-3 last:border-0">
                <div className="flex min-w-0 items-center gap-3">
                  <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold tabular-nums', i < 3 ? 'bg-sale text-white' : 'bg-muted text-muted-foreground')}>{i + 1}</span>
                  <ProductArt name={d.name} category={d.category} className="size-10" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{d.name}</p>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                      <span className="size-1.5 shrink-0 rounded-full" style={{ background: BRAND_STYLE[d.brand].color }} aria-hidden />
                      {BRAND_STYLE[d.brand].label} · 개당 <span className="tabular-nums">{won(d.unitPrice)}</span> · <span className="text-save tabular-nums">{won(d.originalPrice)} 이득</span>
                    </p>
                  </div>
                </div>
                <AddButton dealId={d.id} onAdd={() => addOne(d.id)} />
              </li>
            ))}
          </ol>
          {locked && honey.length > visible.length && (
            <div className="mt-1">
              {/* 다음 순위 미리보기: 이름은 흐리게, 몇 개 더 있는지 보여줘요 */}
              <div className="pointer-events-none relative select-none" aria-hidden>
                {honey.slice(visible.length, visible.length + 2).map((d, i) => (
                  <div key={d.id} className="flex items-center gap-3 border-b py-3 opacity-70 last:border-0">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground tabular-nums">{visible.length + i + 1}</span>
                    <ProductArt name={d.name} category={d.category} className="size-10 blur-[3px]" />
                    <div className="min-w-0 flex-1 blur-[5px]">
                      <p className="truncate text-sm font-medium">{d.name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">개당 {won(d.unitPrice)}</p>
                    </div>
                  </div>
                ))}
                <div className="absolute inset-0 bg-gradient-to-b from-card/0 via-card/40 to-card" />
              </div>
              <button type="button" disabled={busy} onClick={unlock}
                className="group relative mt-1 flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-[#ff6a3d] via-[#ff3b30] to-[#ff2d6f] px-4 py-3.5 text-white animate-breathe active:scale-[0.98] disabled:opacity-70">
                <span className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent animate-shine" aria-hidden />
                <Gift className="size-5 shrink-0 animate-wiggle" aria-hidden />
                <span className="text-[15px] font-bold">
                  {busy ? '광고 불러오는 중…' : <>숨은 꿀템 <span className="tabular-nums">{honey.length - visible.length}</span>개 더 보기</>}
                </span>
                <span className="rounded-md bg-white/25 px-1.5 py-0.5 text-[10px] font-bold">광고</span>
              </button>
              <p className="mt-1.5 text-center text-[11px] text-muted-foreground">짧은 광고를 끝까지 보면 오늘의 꿀템이 모두 열려요</p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="px-0.5 pt-2">
        <p className="flex items-center gap-1.5 font-display text-[15px] font-bold tracking-tight"><Trophy className="size-4" />같은 상품, 어디가 제일 쌀까?</p>
        <p className="mt-0.5 text-xs text-muted-foreground">여러 편의점에서 동시에 행사 중인 상품의 개당 실질가를 비교해요</p>
      </div>

      {index.compareGroups.length === 0 && (
        <Card className="p-6 text-center text-[13px] text-muted-foreground">이번 달은 여러 편의점이 겹치는 행사 상품이 없어요</Card>
      )}

      {index.compareGroups.slice(0, showAll ? undefined : 5).map((group) => {
        const best = group[0];
        const diff = group[group.length - 1].unitPrice - best.unitPrice;
        return (
          <Card key={best.normalizedKey}>
            <CardHeader className="flex-row items-start justify-between gap-2">
              <CardTitle className="font-sans text-sm font-semibold tracking-normal">{best.name}</CardTitle>
              {diff > 0 ? (
                <Badge variant="save">{BRAND_STYLE[best.brand].label} 개당 -{won(diff)}</Badge>
              ) : (
                <Badge variant="secondary">가격 동일</Badge>
              )}
            </CardHeader>
            <CardContent className="pt-3">
              <ul className="divide-y rounded-lg border">
                {group.map((item, i) => {
                  const win = i === 0 && diff > 0;
                  return (
                    <li key={item.id} className={cn('flex items-center justify-between gap-2 px-3 py-2.5', win && 'bg-save-soft/60')}>
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="flex w-[4.75rem] shrink-0 items-center gap-1.5 truncate text-xs font-medium">
                          <span className="size-1.5 rounded-full" style={{ background: BRAND_STYLE[item.brand].color }} aria-hidden />
                          {BRAND_STYLE[item.brand].label}
                        </span>
                        <PromoBadge promo={item.promo} />
                        <span className={cn('ml-1 text-sm whitespace-nowrap tabular-nums', win ? 'font-semibold' : 'text-muted-foreground')}>개당 {won(item.unitPrice)}</span>
                      </div>
                      <Button variant={win ? 'default' : 'outline'} size="xs" onClick={() => addOne(item.id)}>담기</Button>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        );
      })}

      {!showAll && index.compareGroups.length > 5 && (
        <Button variant="outline" className="w-full" onClick={() => setShowAll(true)}>
          비교 상품 {index.compareGroups.length - 5}개 더 보기
        </Button>
      )}
    </section>
  );
}

const UNLOCK_KEY = 'pyeonteori-honey-unlocked';
function readUnlockedDay(): string | null {
  try { return localStorage.getItem(UNLOCK_KEY); } catch { return null; }
}
function saveUnlockedDay(day: string) {
  try { localStorage.setItem(UNLOCK_KEY, day); } catch { /* 저장 불가 환경 */ }
}

/** 다음 꿀템 교체(한국 자정)까지 "3시간 12분" — 1분마다 갱신 */
function useCountdown(): string {
  const [ms, setMs] = useState(() => msUntilKstMidnight());
  useEffect(() => {
    const t = setInterval(() => setMs(msUntilKstMidnight()), 30_000);
    return () => clearInterval(t);
  }, []);
  const m = Math.max(1, Math.ceil(ms / 60_000));
  const h = Math.floor(m / 60);
  return h > 0 ? `${h}시간 ${m % 60}분` : `${m}분`;
}
