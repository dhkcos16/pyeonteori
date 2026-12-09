import { useMemo, useState } from 'react';
import { Button } from '@toss/tds-mobile';
import type { BrandCode } from '@shared/types/deal';
import { won } from '@shared/utils/format';
import { formatDistance, rankDealsForBrand, walkMinutes, type NearbyStore } from '@shared/utils/nearby';
import { BrandBadge, PromoBadge } from '../components/Badges';
import { toast } from '../components/Toast';
import { BRAND_STYLE } from '../lib/brand';
import type { DealIndex } from '../lib/data';
import { fetchNearby, groupByBrand } from '../lib/nearby';
import { getMyLocation, haptic, logEvent, openExternal } from '../lib/toss';
import { playSfx } from '../lib/sound';
import { useCartStore } from '../stores/useCartStore';

type State =
  | { s: 'idle' }
  | { s: 'busy'; step: 'locating' | 'searching' }
  | { s: 'denied' }
  | { s: 'error'; message: string }
  | { s: 'done'; stores: NearbyStore[]; demo: boolean };

export function NearbyTab({ index, onBrowseBrand }: { index: DealIndex; onBrowseBrand: (b: BrandCode) => void }) {
  const [state, setState] = useState<State>({ s: 'idle' });
  const add = useCartStore((st) => st.add);

  const search = async () => {
    setState({ s: 'busy', step: 'locating' });
    const loc = await getMyLocation();
    if (loc === 'denied') { logEvent('nearby_denied'); setState({ s: 'denied' }); return; }
    if (loc === 'unavailable') { setState({ s: 'error', message: '지금은 위치를 확인할 수 없어요. 잠시 후 다시 시도해 주세요.' }); return; }
    setState({ s: 'busy', step: 'searching' });
    try {
      const { stores, demo } = await fetchNearby(loc.lat, loc.lng);
      logEvent('nearby_search', { stores: stores.length, demo });
      setState({ s: 'done', stores, demo });
    } catch (e) {
      setState({
        s: 'error',
        message: (e as Error).message === 'rate_limited' ? '요청이 많아요. 1분 뒤에 다시 시도해 주세요.' : '근처 편의점을 불러오지 못했어요. 다시 시도해 주세요.',
      });
    }
  };

  const groups = useMemo(() => (state.s === 'done' ? groupByBrand(state.stores) : []), [state]);

  return (
    <section className="space-y-3.5 animate-fade-up">
      <div className="rounded-2xl bg-gradient-to-r from-toss-blue-light to-indigo-50 p-4">
        <p className="text-[14px] font-extrabold text-toss-blue-dark">📍 내 주변 편의점, 지금 뭐 살까?</p>
        <p className="mt-1 text-[12px] leading-relaxed text-grey-700">
          반경 1km 안의 CU·GS25·세븐일레븐·이마트24를 찾아서, 그 편의점에서 이번 달 가장 이득인 행사 상품을 골라 드려요.
        </p>
        {state.s !== 'done' && (
          <div className="mt-3">
            <Button display="block" loading={state.s === 'busy'} onClick={search}>내 위치로 찾기</Button>
          </div>
        )}
        <p className="mt-2 text-[11px] text-grey-500">위치는 근처 편의점을 찾을 때만 쓰고 저장하지 않아요.</p>
      </div>

      {state.s === 'busy' && (
        <p className="px-1 text-[12px] font-semibold text-grey-500">{state.step === 'locating' ? '위치 확인 중…' : '근처 편의점 찾는 중…'}</p>
      )}

      {state.s === 'denied' && (
        <div className="card space-y-2 p-5 text-center">
          <p className="text-[14px] font-bold">위치 권한이 꺼져 있어요</p>
          <p className="text-[12px] text-grey-500">권한을 허용하면 근처 편의점을 찾을 수 있어요. 위치 없이도 '행사 찾기'에서 편의점을 골라 볼 수 있어요.</p>
          <div className="flex gap-2 pt-1">
            <button onClick={() => onBrowseBrand('CU')} className="flex-1 rounded-xl bg-grey-100 py-2.5 text-[13px] font-bold">편의점 골라 보기</button>
            <button onClick={search} className="flex-1 rounded-xl bg-toss-blue py-2.5 text-[13px] font-bold text-white">다시 시도</button>
          </div>
        </div>
      )}

      {state.s === 'error' && (
        <div className="card space-y-2 p-5 text-center">
          <p className="text-[13px] text-grey-700">{state.message}</p>
          <button onClick={search} className="rounded-xl bg-grey-100 px-4 py-2 text-[13px] font-bold">다시 시도</button>
        </div>
      )}

      {state.s === 'done' && (
        <>
          <div className="flex items-center justify-between px-1">
            <span className="text-[12px] font-semibold text-grey-700">
              반경 1km · 편의점 {state.stores.length}곳{state.demo && ' (예시 매장)'}
            </span>
            <button onClick={search} className="text-[12px] font-semibold text-toss-blue">↻ 다시 찾기</button>
          </div>

          {groups.length === 0 && (
            <div className="card space-y-1.5 p-6 text-center">
              <p className="text-[14px] font-bold">1km 안에 4사 편의점이 없어요</p>
              <p className="text-[12px] text-grey-500">'꿀템 · 비교 TOP'에서 이번 달 가성비 상품을 볼 수 있어요.</p>
            </div>
          )}

          {groups.map((g, gi) => {
            const picks = rankDealsForBrand(index.dataset.items, g.brand, index.best, 3);
            const total = index.dataset.items.filter((d) => d.brand === g.brand).length;
            return (
              <div key={g.brand} className="card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <BrandBadge brand={g.brand} />
                      {gi === 0 && <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">가장 가까워요</span>}
                    </div>
                    <p className="mt-1 truncate text-[15px] font-extrabold">{g.nearest.name}</p>
                    <p className="text-[12px] text-grey-500">
                      <span className="font-bold whitespace-nowrap text-grey-900">{formatDistance(g.nearest.distance)} · 도보 {walkMinutes(g.nearest.distance)}분</span>
                      {g.count > 1 && ` · 근처 ${BRAND_STYLE[g.brand].label} ${g.count}곳`}
                    </p>
                  </div>
                  {g.nearest.placeUrl && (
                    <button onClick={() => openExternal(g.nearest.placeUrl)} className="shrink-0 rounded-lg bg-grey-100 px-2.5 py-1.5 text-[11px] font-bold text-grey-700">지도</button>
                  )}
                </div>

                {picks.length === 0 ? (
                  <p className="mt-3 rounded-xl bg-grey-50 p-3 text-[12px] text-grey-500">이번 달 이 편의점 행사 정보가 아직 없어요.</p>
                ) : (
                  <>
                    <p className="mt-3 text-[12px] font-bold text-grey-700">여기서 살만한 것</p>
                    <ul className="mt-1">
                      {picks.map((d) => {
                        const b = index.best.get(d.id);
                        return (
                          <li key={d.id} className="flex items-center justify-between gap-2 border-b border-grey-100 py-2.5 last:border-0">
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-bold">{d.name}</p>
                              <p className="flex flex-wrap items-center gap-1 text-[11px] text-grey-500">
                                <PromoBadge promo={d.promo} />
                                <span className="font-bold whitespace-nowrap text-toss-blue">개당 {won(d.unitPrice)}</span>
                                {b && <span className="whitespace-nowrap font-bold text-emerald-700">🏆 타사보다 -{won(b.cheaperBy)}</span>}
                              </p>
                            </div>
                            <button
                              onClick={() => { add(d.id, 1); haptic('tickWeak'); playSfx('add'); logEvent('cart_add', { id: d.id, from: 'nearby' }); toast('장바구니에 담았어요'); }}
                              className="shrink-0 rounded-lg bg-grey-100 px-2.5 py-1.5 text-[11px] font-bold"
                            >
                              + 담기
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    <button onClick={() => onBrowseBrand(g.brand)} className="mt-2 w-full rounded-xl bg-grey-100 py-2.5 text-[12px] font-bold text-grey-700">
                      {BRAND_STYLE[g.brand].label} 행사 {total}개 전체 보기 →
                    </button>
                  </>
                )}
              </div>
            );
          })}
          <p className="px-1 text-[10px] leading-relaxed text-grey-500">
            매장 정보: 카카오 로컬. 행사는 편의점 본사 기준이라 매장마다 재고·참여 여부가 다를 수 있어요.
          </p>
        </>
      )}
    </section>
  );
}
