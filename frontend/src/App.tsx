import { useCallback, useEffect, useState } from 'react';
import { won } from '@shared/utils/format';
import { SavingsBanner } from './components/SavingsBanner';
import { Toast } from './components/Toast';
import { logEvent } from './lib/toss';
import { useDeals, type DealIndex } from './lib/data';
import { useCartTotals } from './lib/useCartTotals';
import { CartSheet } from './pages/CartSheet';
import { HomeTab } from './pages/HomeTab';
import { HoneyTopTab } from './pages/HoneyTopTab';
import { NearbyTab } from './pages/NearbyTab';
import { nearbyEnabled } from './lib/nearby';
import type { BrandCode } from '@shared/types/deal';
import { useCartStore } from './stores/useCartStore';
import { setSoundOn, useSoundOn } from './lib/sound';
import { ChevronLeft, ShoppingCart, Volume2, VolumeX } from 'lucide-react';
import { Button } from './components/ui/button';
import { Tabs, TabsList, TabsTrigger } from './components/ui/tabs';

type Tab = 'home' | 'honey' | 'nearby';

export default function App() {
  const state = useDeals();
  return (
    <div className="relative mx-auto flex min-h-dvh max-w-[480px] flex-col bg-background">
      {state.status === 'ready' ? (
        <Main index={state.index} />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          {state.status === 'loading' ? (
            <p className="text-sm text-muted-foreground">이번 달 행사 불러오는 중…</p>
          ) : (
            <>
              <p className="text-[15px] font-semibold">행사 정보를 불러오지 못했어요</p>
              <p className="text-xs text-muted-foreground">네트워크 상태를 확인하고 다시 시도해 주세요 ({state.message})</p>
              <Button onClick={state.retry}>다시 시도</Button>
            </>
          )}
        </div>
      )}
      <Toast />
    </div>
  );
}

function Main({ index }: { index: DealIndex }) {
  const [tab, setTab] = useState<Tab>('home');
  const [cartOpen, setCartOpen] = useState(false);
  const [home, setHome] = useState<{ brand: BrandCode | 'ALL'; key: number }>({ brand: 'ALL', key: 0 });
  const browseBrand = useCallback((brand: BrandCode) => {
    setHome((h) => ({ brand, key: h.key + 1 }));
    setTab('home');
    window.scrollTo(0, 0);
  }, []);
  const tabs: [Tab, string][] = [['home', '행사 찾기'], ['honey', '꿀템 · 비교'], ...(nearbyEnabled() ? [['nearby', '내 주변'] as [Tab, string]] : [])];
  const { totals } = useCartTotals(index);
  const month = Number(index.dataset.month.slice(5));
  const sound = useSoundOn();

  useEffect(() => {
    useCartStore.getState().syncMonth(index.dataset.month, new Set(index.byId.keys()));
  }, [index]);

  // 장바구니는 히스토리 한 칸으로 연다 → 시스템 뒤로가기로 자연스럽게 닫힘 (뒤로가기 차단 없음)
  useEffect(() => {
    const onPop = () => setCartOpen(history.state?.view === 'cart');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const openCart = useCallback(() => {
    if (cartOpen) return;
    try { history.pushState({ view: 'cart' }, ''); } catch { /* 샌드박스 등에서 막히면 뒤로가기 버튼만 사용 */ }
    setCartOpen(true);
    window.scrollTo(0, 0);
    if (totals.totalSets > 0) logEvent('cart_checkout_preview', { sets: totals.totalSets, saved: totals.totalSaved });
  }, [cartOpen, totals]);
  const closeCart = useCallback(() => {
    if (history.state?.view === 'cart') history.back();
    else setCartOpen(false);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
        <div className="flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            {cartOpen ? (
              <Button variant="ghost" size="icon-sm" onClick={closeCart} aria-label="뒤로가기" className="-ml-2"><ChevronLeft className="size-5" /></Button>
            ) : (
              <div className="flex size-7 items-center justify-center rounded-md bg-primary text-[11px] font-bold text-primary-foreground">1+</div>
            )}
            <h1 className="font-display text-[17px] font-extrabold tracking-tight">
              {cartOpen ? '장바구니' : <>편털이 <span className="ml-0.5 font-sans text-xs font-normal tracking-normal text-muted-foreground">{month}월 행사</span></>}
            </h1>
          </div>
          {!cartOpen && (
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon-sm" onClick={() => setSoundOn(!sound)} aria-label={sound ? '효과음 끄기' : '효과음 켜기'} aria-pressed={sound} className="text-muted-foreground">
                {sound ? <Volume2 /> : <VolumeX />}
              </Button>
              <Button variant="outline" size="sm" onClick={openCart} aria-label={`장바구니 ${totals.totalSets}세트`} className="gap-1.5">
                <ShoppingCart />
                <span className="tabular-nums">{totals.totalSets}</span>
                {totals.totalSaved > 0 && <span className="font-semibold text-save tabular-nums">{won(totals.totalSaved)}</span>}
              </Button>
            </div>
          )}
        </div>
        {!cartOpen && (
          <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="px-4 pb-3">
            <TabsList className="w-full">
              {tabs.map(([k, label]) => <TabsTrigger key={k} value={k}>{label}</TabsTrigger>)}
            </TabsList>
          </Tabs>
        )}
      </header>

      <main className="flex-1 bg-muted/40 px-4 pt-4 pb-32">
        {cartOpen ? (
          <CartSheet index={index} onBrowse={closeCart} />
        ) : tab === 'home' ? (
          <HomeTab key={home.key} index={index} initialBrand={home.brand} />
        ) : tab === 'honey' ? (
          <HoneyTopTab index={index} />
        ) : (
          <NearbyTab index={index} onBrowseBrand={browseBrand} />
        )}
        <footer className="mt-8 space-y-1 text-center text-[11px] leading-relaxed text-muted-foreground">
          <p>{index.dataset.month} 기준 · {index.dataset.totalCount}개 상품 · 전체이용가(주류·담배 제외)</p>
          <p>행사 정보는 매장 사정에 따라 다를 수 있어요. 구매 전 매장에서 확인해 주세요.</p>
        </footer>
      </main>

      {!cartOpen && <SavingsBanner totals={totals} onOpen={openCart} />}
    </>
  );
}
