import type { BrandCode, DealItem } from '../types/deal';
import type { BestPriceInfo } from './price-calc';

/** 근처 편의점 한 곳 (서버 /nearby 응답) */
export interface NearbyStore {
  id: string;
  brand: BrandCode;
  name: string; // 예: "GS25 역삼점"
  distance: number; // m
  address: string;
  placeUrl: string;
}

const BRAND_PATTERNS: [BrandCode, RegExp][] = [
  ['GS25', /^\s*gs\s*25|^\s*지에스\s*25/i],
  ['CU', /^\s*cu(?![a-z])|^\s*씨유/i],
  ['SEVEN', /^\s*(세븐일레븐|7-?eleven|세븐\s*일레븐)/i],
  ['EMART24', /^\s*(이마트\s*24|emart\s*24)/i],
];

/** 카카오 장소명("CU 역삼점", "GS25 강남역점", "세븐일레븐 서초점")에서 브랜드를 알아내요. 4사가 아니면 null */
export function brandFromPlaceName(placeName: string): BrandCode | null {
  for (const [code, re] of BRAND_PATTERNS) if (re.test(placeName)) return code;
  return null;
}

/** 걸어서 몇 분 (분당 67m, 최소 1분) */
export function walkMinutes(distanceM: number): number {
  return Math.max(1, Math.round(distanceM / 67));
}

export function formatDistance(m: number): string {
  return m < 1000 ? `${Math.round(m / 10) * 10}m` : `${(m / 1000).toFixed(1)}km`;
}

/**
 * 한 브랜드 매장에서 "살만한 것" 순서.
 * 꿀템 → 4사 최저가(타사보다 개당 싸게) → 한 세트당 아끼는 금액 큰 순.
 */
export function rankDealsForBrand(
  items: DealItem[],
  brand: BrandCode,
  best: Map<string, BestPriceInfo>,
  limit = 3,
): DealItem[] {
  const score = (d: DealItem) =>
    (d.isHoneyPick ? 100_000 : 0) + (best.get(d.id)?.cheaperBy ?? 0) * 10 + d.originalPrice;
  return items
    .filter((d) => d.brand === brand)
    .sort((a, b) => score(b) - score(a))
    .slice(0, limit);
}

export interface BrandGroup {
  brand: BrandCode;
  nearest: NearbyStore;
  count: number;
}

/** 브랜드별로 가장 가까운 매장만 남기고, 가까운 브랜드 순으로 */
export function groupByBrand(stores: NearbyStore[]): BrandGroup[] {
  const m = new Map<BrandCode, BrandGroup>();
  for (const s of [...stores].sort((a, b) => a.distance - b.distance)) {
    const g = m.get(s.brand);
    if (g) g.count++;
    else m.set(s.brand, { brand: s.brand, nearest: s, count: 1 });
  }
  return [...m.values()];
}
