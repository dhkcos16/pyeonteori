import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import type { BrandCode, CategoryCode, PromoType } from '@shared/types/deal';
import { matchSearch } from '@shared/utils/chosung';
import { AdBanner } from '../components/AdBanner';
import { DealCard } from '../components/DealCard';
import { logEvent } from '../lib/toss';
import { BRAND_ORDER, BRAND_STYLE, CATEGORY_META } from '../lib/brand';
import type { DealIndex } from '../lib/data';
import { useCartStore } from '../stores/useCartStore';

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
    <section className="space-y-3.5 animate-fade-up">
      <div className="card space-y-2.5 p-3.5">
        <div className="relative">
          <span className="absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-grey-500" aria-hidden>🔍</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="search"
            inputMode="search"
            enterKeyHint="search"
            aria-label="상품 검색"
            placeholder="초성·상품명 검색 (예: ㅋㄹ, 제로, 몬스터)"
            className="w-full rounded-xl bg-grey-100 py-2.5 pr-9 pl-9 text-[14px] font-medium placeholder-grey-500 transition focus:bg-white focus:ring-2 focus:ring-toss-blue focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button aria-label="검색어 지우기" onClick={() => setQuery('')} className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full bg-grey-200 px-1.5 text-xs text-grey-700">✕</button>
          )}
        </div>
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
          <span className="shrink-0 text-[11px] text-grey-500">인기</span>
          {QUICK.map((c) => (
            <button key={c.q} onClick={() => setQuery(c.q)} className="shrink-0 rounded-full bg-grey-100 px-2.5 py-1 text-[11px] font-semibold text-grey-700">{c.label}</button>
          ))}
        </div>
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto" role="group" aria-label="편의점">
        <Chip active={brand === 'ALL'} onClick={() => setBrand('ALL')}>전체</Chip>
        {BRAND_ORDER.map((b) => (
          <Chip key={b} active={brand === b} onClick={() => setBrand(b)} color={BRAND_STYLE[b].color}>{BRAND_STYLE[b].label}</Chip>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-grey-200 bg-white p-1" role="group" aria-label="행사 종류">
          {(['ALL', '1+1', '2+1'] as const).map((p) => (
            <button key={p} aria-pressed={promo === p} onClick={() => setPromo(p)}
              className={`rounded-lg px-3 py-1 text-[12px] font-semibold ${promo === p ? 'bg-toss-blue font-bold text-white' : 'text-grey-700'}`}>
              {p === 'ALL' ? '전체' : p}
            </button>
          ))}
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="정렬"
          className="rounded-xl border border-grey-200 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-grey-700 focus:outline-none">
          <option value="popular">인기순</option>
          <option value="unit_asc">개당 최저가순</option>
          <option value="discount_desc">할인율순</option>
        </select>
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto" role="group" aria-label="카테고리">
        <Chip small active={cat === 'ALL'} onClick={() => setCat('ALL')}>전체 품목</Chip>
        {CATEGORIES.map((c) => (
          <Chip small key={c} active={cat === c} onClick={() => setCat(c)}>{CATEGORY_META[c].emoji} {CATEGORY_META[c].label}</Chip>
        ))}
        <Chip small active={favOnly} onClick={() => setFavOnly((v) => !v)}>♥ 찜</Chip>
      </div>

      <div className="flex items-center justify-between px-1">
        <span className="text-[12px] font-semibold text-grey-700">총 {list.length}개 행사 상품</span>
        <span className="text-[11px] text-grey-500">개당 실질가 자동 계산</span>
      </div>

      {list.length === 0 ? (
        <div className="card space-y-1.5 p-8 text-center">
          <p className="text-2xl">🔎</p>
          <p className="text-[14px] font-bold">조건에 맞는 행사 상품이 없어요</p>
          <p className="text-[12px] text-grey-500">다른 편의점이나 초성(예: ㅋㄹ, ㅁㅅㅌ)으로 찾아보세요</p>
          <button onClick={resetFilters} className="mt-2 rounded-xl bg-grey-100 px-4 py-2 text-[12px] font-bold">필터 초기화</button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {list.map((d) => <DealCard key={d.id} deal={d} best={index.best.get(d.id)} />)}
        </div>
      )}

      <AdBanner />
    </section>
  );
}

function Chip({ active, onClick, children, color, small }: { active: boolean; onClick: () => void; children: React.ReactNode; color?: string; small?: boolean }) {
  return (
    <button
      aria-pressed={active}
      onClick={onClick}
      style={!active && color ? { color } : undefined}
      className={`shrink-0 border font-semibold ${small ? 'rounded-lg px-3 py-1 text-[11px]' : 'rounded-full px-3.5 py-1.5 text-[12px]'} ${
        active ? 'border-grey-900 bg-grey-900 font-bold text-white' : 'border-grey-200 bg-white text-grey-700'
      }`}
    >
      {children}
    </button>
  );
}
