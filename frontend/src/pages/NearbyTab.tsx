import { useMemo, useState } from 'react';
import type { BrandCode } from '@shared/types/deal';
import { won } from '@shared/utils/format';
import { formatDistance, rankDealsForBrand, walkMinutes, type NearbyStore } from '@shared/utils/nearby';
import { AddButton, MapButton, mapButtonBelow } from '../components/ActionButtons';
import { BrandBadge, PromoBadge } from '../components/Badges';
import { ProductArt } from '../components/ProductArt';
import { toast } from '../components/Toast';
import { BRAND_STYLE } from '../lib/brand';
import type { DealIndex } from '../lib/data';
import { fetchNearby, groupByBrand } from '../lib/nearby';
import { getMyLocation, haptic, logEvent, openExternal } from '../lib/toss';
import { playSfx } from '../lib/sound';
import { CART } from '../lib/cart-look';
import { useCartStore } from '../stores/useCartStore';
import { ArrowRight, Loader2, MapPin, Navigation, RotateCw, Trophy } from 'lucide-react';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';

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
    <section className="space-y-3 animate-fade-up">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-1.5"><MapPin className="size-4" />내 주변 편의점, 지금 뭐 살까?</CardTitle>
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            반경 1km 안의 CU·GS25·세븐일레븐·이마트24를 찾아서, 그 편의점에서 이번 달 가장 이득인 행사 상품을 골라 드려요.
          </p>
        </CardHeader>
        <CardContent className="space-y-2">
          {state.s !== 'done' && (
            <Button size="lg" className="w-full" disabled={state.s === 'busy'} onClick={search}>
              {state.s === 'busy' ? <><Loader2 className="animate-spin" />{state.step === 'locating' ? '위치 확인 중…' : '근처 편의점 찾는 중…'}</> : <><Navigation />내 위치로 찾기</>}
            </Button>
          )}
          <p className="text-xs text-muted-foreground">위치는 근처 편의점을 찾을 때만 쓰고 저장하지 않아요.</p>
        </CardContent>
      </Card>

      {state.s === 'denied' && (
        <Card className="space-y-2 p-5 text-center">
          <p className="text-sm font-semibold">위치 권한이 꺼져 있어요</p>
          <p className="text-xs text-muted-foreground">권한을 허용하면 근처 편의점을 찾을 수 있어요. 위치 없이도 '행사 찾기'에서 편의점을 골라 볼 수 있어요.</p>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="flex-1" onClick={() => onBrowseBrand('CU')}>편의점 골라 보기</Button>
            <Button className="flex-1" onClick={search}>다시 시도</Button>
          </div>
        </Card>
      )}

      {state.s === 'error' && (
        <Card className="space-y-3 p-5 text-center">
          <p className="text-[13px] text-muted-foreground">{state.message}</p>
          <Button variant="outline" size="sm" onClick={search}>다시 시도</Button>
        </Card>
      )}

      {state.s === 'done' && (
        <>
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[13px] font-medium">
              반경 1km · 편의점 <span className="tabular-nums">{state.stores.length}</span>곳{state.demo && <span className="text-muted-foreground"> (예시 매장)</span>}
            </span>
            <Button variant="ghost" size="xs" onClick={search} className="text-muted-foreground"><RotateCw />다시 찾기</Button>
          </div>

          {groups.length === 0 && (
            <Card className="space-y-1.5 p-6 text-center">
              <p className="text-sm font-semibold">1km 안에 4사 편의점이 없어요</p>
              <p className="text-xs text-muted-foreground">'꿀템 · 비교'에서 이번 달 가성비 상품을 볼 수 있어요.</p>
            </Card>
          )}

          {groups.map((g, gi) => {
            const picks = rankDealsForBrand(index.dataset.items, g.brand, index.best, 3);
            const total = index.dataset.items.filter((d) => d.brand === g.brand).length;
            return (
              <Card key={g.brand}>
                <CardHeader className="flex-row items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <BrandBadge brand={g.brand} />
                      {gi === 0 && <Badge variant="save">가장 가까워요</Badge>}
                    </div>
                    <p className="mt-1.5 truncate text-[15px] font-semibold">{g.nearest.name}</p>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-medium whitespace-nowrap text-foreground">{formatDistance(g.nearest.distance)} · 도보 {walkMinutes(g.nearest.distance)}분</span>
                      {g.count > 1 && ` · 근처 ${BRAND_STYLE[g.brand].label} ${g.count}곳`}
                    </p>
                  </div>
                  {g.nearest.placeUrl && !mapButtonBelow && <MapButton onClick={() => openExternal(g.nearest.placeUrl)} />}
                </CardHeader>
                {g.nearest.placeUrl && mapButtonBelow && <div className="px-4 pt-3"><MapButton onClick={() => openExternal(g.nearest.placeUrl)} /></div>}
                <CardContent className="pt-3">
                  {picks.length === 0 ? (
                    <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">이번 달 이 편의점 행사 정보가 아직 없어요.</p>
                  ) : (
                    <>
                      <p className="text-xs font-medium text-muted-foreground">여기서 살만한 것</p>
                      <ul className="mt-1">
                        {picks.map((d) => {
                          const b = index.best.get(d.id);
                          return (
                            <li key={d.id} className="flex items-center justify-between gap-2 border-b py-2.5 last:border-0">
                              <div className="flex min-w-0 items-center gap-3">
                              <ProductArt name={d.name} category={d.category} className="size-10" />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium">{d.name}</p>
                                <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                                  <PromoBadge promo={d.promo} />
                                  <span className="font-medium whitespace-nowrap text-foreground tabular-nums">개당 {won(d.unitPrice)}</span>
                                  {b && <span className="inline-flex items-center gap-0.5 whitespace-nowrap text-save"><Trophy className="size-3" />타사보다 -{won(b.cheaperBy)}</span>}
                                </p>
                              </div>
                              </div>
                              <AddButton dealId={d.id}
                                onAdd={() => { add(d.id, 1); haptic('tickWeak'); playSfx('add'); logEvent('cart_add', { id: d.id, from: 'nearby' }); toast(CART.added); }} />
                            </li>
                          );
                        })}
                      </ul>
                      <Button variant="secondary" size="sm" className="mt-2 w-full" onClick={() => onBrowseBrand(g.brand)}>
                        {BRAND_STYLE[g.brand].label} 행사 {total}개 전체 보기<ArrowRight />
                      </Button>
                    </>
                  )}
                </CardContent>
              </Card>
            );
          })}
          <p className="px-0.5 text-[11px] leading-relaxed text-muted-foreground">
            매장 정보: 카카오 로컬. 행사는 편의점 본사 기준이라 매장마다 재고·참여 여부가 다를 수 있어요.
          </p>
        </>
      )}
    </section>
  );
}
