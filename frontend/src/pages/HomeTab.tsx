import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import type { BrandCode, CategoryCode, PromoType } from '@shared/types/deal';
import { matchSearch } from '@shared/utils/chosung';
import { AdBanner } from '../components/AdBanner';
import { DealCard } from '../components/DealCard';
import { logEvent } from '../lib/toss';
import { BRAND_ORDER, BRAND_STYLE, CATEGORY_META } from '../lib/brand';
import type { DealIndex } from '../lib/data';
import { useCartStore } from '../stores/useCartStore';
import { Heart, Search, SearchX, X } from 'lucide-react';
import { cn } from '../lib/utils';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';

type Sort = 'popular' | 'unit_asc' | 'discount_desc';
const QUICK = [
  { q: 'ㅋㄹ', label: 'ㅋㄹ (콜라)' },
  { q: 'ㅁㅅㅌ', label: 'ㅁㅅㅌ (몬스터)' },
  { q: '제로', label: '제로' },
  { q: '프로틴', label: '프로틴' },
];
const CATEGORIES: CategoryCode[] = ['drink', 'snack', 'icecream', 'food', 'life'];

export function HomeTab({ index, initialBrand = 'ALL' }: { index: DealIndex; initialBrand?: BrandCode | 'ALL' }) {
  const [query, setQuery] = useState('');
  const [brand, setBrand] = useState<BrandCode | 'ALL'>(initialBrand);
  const [promo, setPromo] = useState<PromoType | 'ALL'>('ALL');
  const [cat, setCat] = useState<CategoryCode | 'ALL'>('ALL');
  const [sort, setSort] = useState<Sort>('popular');
  const [favOnly, setFavOnly] = useState(false);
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
        matchSearch(d, q),
    );
    const bestOf = (id: string) => index.best.get(id)?.cheaperBy ?? 0;
    if (sort === 'unit_asc') out.sort((a, b) => a.unitPrice - b.unitPrice);
    else if (sort === 'discount_desc') out.sort((a, b) => b.discountRate - a.discountRate || a.unitPrice - b.unitPrice);
    else out.sort((a, b) => Number(!!b.isHoneyPick) - Number(!!a.isHoneyPick) || bestOf(b.id) - bestOf(a.id) || b.discountRate - a.discountRate);
    return out;
  }, [index, brand, promo, cat, sort, q, favOnly, favorites]);

  const resetFilters = () => { setQuery(''); setBrand('ALL'); setPromo('ALL'); setCat('ALL'); setFavOnly(false); };

  return (
    <section className="space-y-3 animate-fade-up">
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
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
          <span className="shrink-0 text-xs text-muted-foreground">인기</span>
          {QUICK.map((c) => (
            <Button key={c.q} variant="secondary" size="xs" onClick={() => setQuery(c.q)} className="h-6 rounded-full px-2.5 text-[11px] font-normal">{c.label}</Button>
          ))}
        </div>
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto" role="group" aria-label="편의점">
        <Chip active={brand === 'ALL'} onClick={() => setBrand('ALL')}>전체</Chip>
        {BRAND_ORDER.map((b) => (
          <Chip key={b} active={brand === b} onClick={() => setBrand(b)} dot={BRAND_STYLE[b].color}>{BRAND_STYLE[b].label}</Chip>
        ))}
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto" role="group" aria-label="카테고리">
        <Chip active={cat === 'ALL'} onClick={() => setCat('ALL')}>전체 품목</Chip>
        {CATEGORIES.map((c) => (
          <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{CATEGORY_META[c].emoji} {CATEGORY_META[c].label}</Chip>
        ))}
        <Chip active={favOnly} onClick={() => setFavOnly((v) => !v)}><Heart className={cn('size-3', favOnly && 'fill-current')} />찜</Chip>
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex h-8 items-center rounded-lg bg-background p-[3px] shadow-xs ring-1 ring-border" role="group" aria-label="행사 종류">
          {(['ALL', '1+1', '2+1'] as const).map((p) => (
            <button key={p} aria-pressed={promo === p} onClick={() => setPromo(p)}
              className={cn('h-full rounded-md px-3 text-xs font-medium tabular-nums transition-colors', promo === p ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>
              {p === 'ALL' ? '전체' : p}
            </button>
          ))}
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="정렬"
          className="h-8 rounded-md border bg-background px-2.5 text-xs font-medium shadow-xs focus:outline-none">
          <option value="popular">인기순</option>
          <option value="unit_asc">개당 최저가순</option>
          <option value="discount_desc">할인율순</option>
        </select>
      </div>

      <div className="flex items-center justify-between px-0.5 pt-1">
        <span className="text-[13px] font-medium">행사 상품 <span className="tabular-nums">{list.length}</span>개</span>
        <span className="text-xs text-muted-foreground">개당 실질가 자동 계산</span>
      </div>

      {list.length === 0 ? (
        <Card className="flex flex-col items-center gap-1.5 p-8 text-center">
          <SearchX className="size-6 text-muted-foreground" />
          <p className="mt-1 text-sm font-semibold">조건에 맞는 행사 상품이 없어요</p>
          <p className="text-xs text-muted-foreground">다른 편의점이나 초성(예: ㅋㄹ, ㅁㅅㅌ)으로 찾아보세요</p>
          <Button variant="outline" size="sm" onClick={resetFilters} className="mt-2">필터 초기화</Button>
        </Card>
      ) : (
        <div className="space-y-2">
          {list.map((d) => <DealCard key={d.id} deal={d} best={index.best.get(d.id)} />)}
        </div>
      )}

      <AdBanner />
    </section>
  );
}

function Chip({ active, onClick, children, dot }: { active: boolean; onClick: () => void; children: React.ReactNode; dot?: string }) {
  return (
    <button
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors',
        active ? 'border-primary bg-primary text-primary-foreground' : 'bg-background text-foreground/80 shadow-xs',
      )}
    >
      {dot && <span className="size-1.5 rounded-full" style={{ background: dot }} aria-hidden />}
      {children}
    </button>
  );
}
