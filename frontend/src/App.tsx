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

type Tab = 'home' | 'honey' | 'nearby';

export default function App() {
  const state = useDeals();
  return (
    <div className="relative mx-auto flex min-h-dvh max-w-[480px] flex-col bg-grey-100 shadow-[0_20px_50px_rgba(25,31,40,0.14)]">
      {state.status === 'ready' ? (
        <Main index={state.index} />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          {state.status === 'loading' ? (
            <p className="text-[14px] font-semibold text-grey-500">이번 달 행사 불러오는 중…</p>
          ) : (
            <>
              <p className="text-[15px] font-bold">행사 정보를 불러오지 못했어요</p>
              <p className="text-[12px] text-grey-500">네트워크 상태를 확인하고 다시 시도해 주세요 ({state.message})</p>
              <button onClick={state.retry} className="rounded-xl bg-toss-blue px-4 py-2.5 text-[13px] font-bold text-white">다시 시도</button>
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
      <header className="sticky top-0 z-30 border-b border-grey-100 bg-white">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            {cartOpen ? (
              <button onClick={closeCart} aria-label="뒤로가기" className="-ml-1 flex h-8 w-8 items-center justify-center rounded-full active:bg-grey-100">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
              </button>
            ) : (
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-toss-blue text-[12px] font-black text-white">1+</div>
            )}
            <h1 className="text-[16px] font-extrabold tracking-tight">
              {cartOpen ? '편털 장바구니' : <>편털이 <span className="text-[12px] font-semibold text-toss-blue">· {month}월 행사</span></>}
            </h1>
          </div>
          {!cartOpen && (
            <div className="flex items-center gap-1.5">
            <button onClick={() => setSoundOn(!sound)} aria-label={sound ? '효과음 끄기' : '효과음 켜기'} aria-pressed={sound}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[15px] active:bg-grey-100">
              {sound ? '🔊' : '🔇'}
            </button>
            <button onClick={openCart} className="flex items-center gap-1.5 rounded-full bg-toss-blue-light px-3 py-1.5 text-xs font-bold text-toss-blue-dark">
              🛒 장바구니 {totals.totalSets}
              {totals.totalSaved > 0 && <span className="text-emerald-600">{won(totals.totalSaved)} 아낌</span>}
            </button>
            </div>
          )}
        </div>
        {!cartOpen && (
          <nav className="flex px-4" role="tablist">
            {tabs.map(([k, label]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                className={`flex-1 border-b-2 py-3 text-sm ${tab === k ? 'border-grey-900 font-bold' : 'border-transparent font-medium text-grey-500'}`}>
                {label}
              </button>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1 px-4 pt-3.5 pb-32">
        {cartOpen ? (
          <CartSheet index={index} onBrowse={closeCart} />
        ) : tab === 'home' ? (
          <HomeTab key={home.key} index={index} initialBrand={home.brand} />
        ) : tab === 'honey' ? (
          <HoneyTopTab index={index} />
        ) : (
          <NearbyTab index={index} onBrowseBrand={browseBrand} />
        )}
        <footer className="mt-8 space-y-1 text-center text-[10px] leading-relaxed text-grey-500">
          <p>{index.dataset.month} 기준 · {index.dataset.totalCount}개 상품 · 전체이용가(주류·담배 제외)</p>
          <p>행사 정보는 매장 사정에 따라 다를 수 있어요. 구매 전 매장에서 확인해 주세요.</p>
        </footer>
      </main>

      {!cartOpen && <SavingsBanner totals={totals} onOpen={openCart} />}
    </>
  );
}
