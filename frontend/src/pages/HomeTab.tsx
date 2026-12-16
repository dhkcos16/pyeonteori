import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import type { BrandCode, CategoryCode, PromoType } from '@shared/types/deal';
import { matchSearch } from '@shared/utils/chosung';
import { AdBanner } from '../components/AdBanner';
import { DealCard } from '../components/DealCard';
import { CATEGORY_ICON, NOTO_VIEWBOX } from '../components/noto-icons';
import { PromoBanners } from '../components/PromoBanners';
import { ShareAppCard } from '../components/ShareAppButton';
import { buildBanners, matchSpot, SPOT_LABEL, todayLocal, type Banner, type Spotlight } from '../lib/banners';
import { logEvent } from '../lib/toss';
import { BRAND_ORDER, BRAND_STYLE, CATEGORY_META } from '../lib/brand';
import type { DealIndex } from '../lib/data';
import { useCartStore } from '../stores/useCartStore';
import { ChevronDown, Heart, Search, SearchX, X } from 'lucide-react';
import { cn } from '../lib/utils';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';

type Sort = 'popular' | 'unit_asc' | 'discount_desc';
const PAGE = 40;
const CATEGORIES: CategoryCode[] = ['drink', 'snack', 'icecream', 'food', 'life'];

export function HomeTab({ index, initialBrand = 'ALL', onOpenHoney }: { index: DealIndex; initialBrand?: BrandCode | 'ALL'; onOpenHoney: () => void }) {
  const [query, setQuery] = useState('');
  const [brand, setBrand] = useState<BrandCode | 'ALL'>(initialBrand);
  const [promo, setPromo] = useState<PromoType | 'ALL'>('ALL');
  const [cat, setCat] = useState<CategoryCode | 'ALL'>('ALL');
  const [sort, setSort] = useState<Sort>('popular');
  const [favOnly, setFavOnly] = useState(false);
  const [spot, setSpot] = useState<Spotlight | null>(null);
  const listTop = useRef<HTMLDivElement>(null);
  const today = useMemo(() => todayLocal(), []);
  const banners = useMemo(() => buildBanners(index.dataset.items, index.compareGroups, today), [index, today]);
  const favorites = useCartStore((s) => s.favorites);
  const q = useDeferredValue(query);

  useEffect(() => {
    if (!q.trim()) return;
    const t = setTimeout(() => logEvent('search', { q }), 800);
    return () => clearTimeout(t);
  }, [q]);

  const list = useMemo(() => {
    const favSet = new Set(favorites);
    const out = index.dataset.items.filter(
      (d) =>
        (brand === 'ALL' || d.brand === brand) &&
        (promo === 'ALL' || d.promo === promo) &&
        (cat === 'ALL' || d.category === cat) &&
        (!favOnly || favSet.has(d.id)) &&
        (!spot || matchSpot(d, spot, today)) &&
        matchSearch(d, q),
    );
    const bestOf = (id: string) => index.best.get(id)?.cheaperBy ?? 0;
    if (sort === 'unit_asc') out.sort((a, b) => a.unitPrice - b.unitPrice);
    else if (sort === 'discount_desc') out.sort((a, b) => b.discountRate - a.discountRate || a.unitPrice - b.unitPrice);
    else out.sort((a, b) => Number(!!b.isHoneyPick) - Number(!!a.isHoneyPick) || bestOf(b.id) - bestOf(a.id) || b.discountRate - a.discountRate);
    return out;
  }, [index, brand, promo, cat, sort, q, favOnly, favorites, spot, today]);

  // 행사 상품이 수천 개라 한 번에 다 그리지 않고, 화면 끝에 닿을 때마다 PAGE개씩 더 그려요
  const [shown, setShown] = useState(PAGE);
  useEffect(() => setShown(PAGE), [list]);
  const moreRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = moreRef.current;
    if (!el || shown >= list.length) return;
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) setShown((n) => n + PAGE); }, { rootMargin: '600px' });
    io.observe(el);
    return () => io.disconnect();
  }, [shown, list.length]);

  const resetFilters = () => { setQuery(''); setBrand('ALL'); setPromo('ALL'); setCat('ALL'); setFavOnly(false); setSpot(null); };

  const openBanner = (b: Banner) => {
    logEvent('banner_click', { id: b.id });
    if (b.action.kind === 'tab') { onOpenHoney(); return; }
    resetFilters();
    if (b.action.kind === 'spot') setSpot(b.action.spot);
    else { setPromo(b.action.promo); setSort('unit_asc'); }
    requestAnimationFrame(() => listTop.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  return (
    <section className="space-y-3 animate-fade-up">
      <PromoBanners banners={banners} onSelect={openBanner} />
      <ShareAppCard dataset={index.dataset} />
      <div className="space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="search"
            inputMode="search"
            enterKeyHint="search"
            aria-label="상품 검색"
            placeholder="초성·상품명 검색 (예: ㅋㄹ, 제로)"
            className="pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <Button variant="ghost" size="icon-xs" aria-label="검색어 지우기" onClick={() => setQuery('')} className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground">
              <X />
            </Button>
          )}
        </div>
      </div>

      <div className="flex rounded-xl bg-muted p-1" role="group" aria-label="편의점">
        {(['ALL', ...BRAND_ORDER] as const).map((b) => {
          const on = brand === b;
          const label = b === 'ALL' ? '전체' : BRAND_STYLE[b].label;
          return (
            <button key={b} type="button" aria-pressed={on} aria-label={label} onClick={() => setBrand(b)}
              className={cn('flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[9px] text-[13px] whitespace-nowrap transition-colors',
                on ? 'bg-card font-bold text-foreground shadow-sm' : 'font-medium text-foreground/65')}>
              {b !== 'ALL' && <span className="size-1.5 rounded-full" style={{ background: BRAND_STYLE[b].color }} aria-hidden />}
              {label === '세븐일레븐' ? '세븐' : label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-6 gap-1" role="group" aria-label="품목">
        {(['ALL', ...CATEGORIES] as const).map((c) => {
          const on = cat === c;
          return (
            <button key={c} type="button" aria-pressed={on} onClick={() => setCat(c)}
              className={cn('flex flex-col items-center gap-1.5 text-[11px]', on ? 'font-bold text-sale-strong' : 'font-medium text-foreground/65')}>
              <span className={cn('flex size-[50px] items-center justify-center rounded-2xl transition-colors',
                on ? 'bg-sale-soft ring-2 ring-sale ring-inset' : 'bg-muted')}>
                <svg viewBox={NOTO_VIEWBOX} className="size-7" aria-hidden dangerouslySetInnerHTML={{ __html: CATEGORY_ICON[c] }} />
              </span>
              {c === 'ALL' ? '전체' : CATEGORY_META[c].label}
            </button>
          );
        })}
      </div>

      {spot && (
        <div ref={listTop} className="flex scroll-mt-4 items-center justify-between rounded-xl bg-sale-soft px-3 py-2 text-[13px]">
          <span className="font-semibold text-sale-strong">{SPOT_LABEL[spot]}만 보는 중</span>
          <button type="button" onClick={() => setSpot(null)} className="flex items-center gap-0.5 text-xs font-medium text-sale-strong/80" aria-label="모아 보기 해제">
            전체 보기<X className="size-3.5" />
          </button>
        </div>
      )}

      <div ref={spot ? undefined : listTop} className="flex scroll-mt-4 items-center justify-between gap-2 px-0.5 pt-1">
        <span className="text-[13px] font-medium">행사 상품 <b className="tabular-nums">{list.length}</b>개</span>
        <div className="flex items-center gap-3">
          <TextSelect label="행사 종류" value={promo} onChange={(v) => setPromo(v as PromoType | 'ALL')}
            options={[['ALL', '1+1·2+1'], ['1+1', '1+1만'], ['2+1', '2+1만']]} />
          <TextSelect label="정렬" value={sort} onChange={(v) => setSort(v as Sort)}
            options={[['popular', '인기순'], ['unit_asc', '개당 최저가순'], ['discount_desc', '할인율순']]} />
          <button type="button" aria-pressed={favOnly} aria-label="찜한 상품만" onClick={() => setFavOnly((v) => !v)}
            className={cn('-m-1 p-1', favOnly ? 'text-rose-500' : 'text-muted-foreground')}>
            <Heart className={cn('size-[18px]', favOnly && 'fill-current')} />
          </button>
        </div>
      </div>

      {list.length === 0 ? (
        <Card className="flex flex-col items-center gap-1.5 p-8 text-center">
          <SearchX className="size-6 text-muted-foreground" />
          <p className="mt-1 text-sm font-semibold">조건에 맞는 행사 상품이 없어요</p>
          <p className="text-xs text-muted-foreground">다른 편의점이나 초성(예: ㅋㄹ, ㅁㅅㅌ)으로 찾아보세요</p>
          <Button variant="outline" size="sm" onClick={resetFilters} className="mt-2">필터 초기화</Button>
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-x-2.5 gap-y-4">
          {list.slice(0, shown).map((d) => <DealCard key={d.id} deal={d} best={index.best.get(d.id)} />)}
        </div>
      )}
      {shown < list.length && (
        <div ref={moreRef} className="flex justify-center">
          <Button variant="outline" size="sm" onClick={() => setShown((n) => n + PAGE)}>
            <span className="tabular-nums">{list.length - shown}</span>개 더 보기
          </Button>
        </div>
      )}

      <AdBanner />
    </section>
  );
}

/** 글자처럼 보이는 작은 드롭다운 (네이티브 select라 휴대폰 기본 선택창이 떠요) */
function TextSelect({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <span className="relative inline-flex items-center gap-0.5 text-[13px] font-medium">
      {options.find(([v]) => v === value)?.[1]}
      <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden />
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className="absolute inset-0 cursor-pointer opacity-0">
        {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </span>
  );
}
