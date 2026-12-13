import type { BrandCode, CategoryCode, DealDataset, DealItem, PromoType, RawDeal } from '../../shared/types/deal';
import { extractChosung } from '../../shared/utils/chosung';
import { calcDiscountRate, calcUnitPrice } from '../../shared/utils/price-calc';
import { filterAlcohol, isAlcoholOrAdult } from './alcohol-filter';
import { normalizeKey } from './group-compare';

export const BRANDS: BrandCode[] = ['CU', 'GS25', 'SEVEN', 'EMART24'];

export function parsePromo(raw: string): PromoType | null {
  const s = raw.replace(/\s+/g, '').replace('＋', '+');
  if (s === '1+1' || s === '원플러스원') return '1+1';
  if (s === '2+1' || s === '투플러스원') return '2+1';
  return null; // 덤증정·할인 등은 MVP에서 제외
}

const CATEGORY_RULES: [CategoryCode, RegExp][] = [
  ['icecream', /아이스|빙과|파인트/],
  ['drink', /음료|커피|우유|주스|탄산|생수|에너지|차$|두유|프로틴음료|요구르트|라떼/],
  ['snack', /과자|스낵|간식|초콜릿|캔디|젤리|껌|쿠키|빵|디저트/],
  ['food', /식품|간편식|도시락|김밥|라면|면|즉석|햇반|컵반|샌드위치|삼각/],
  ['life', /생활|위생|세제|휴지|화장|건전지|마스크|용품/],
];

export function mapCategory(sourceCategory: string | undefined, name: string): CategoryCode {
  for (const text of [sourceCategory ?? '', name]) {
    for (const [code, re] of CATEGORY_RULES) if (re.test(text)) return code;
  }
  return 'life';
}

export interface NormalizeReport {
  dataset: DealDataset;
  removedAlcohol: { brand: BrandCode; name: string; matched: string[] }[];
  skipped: { brand: BrandCode; name: string; reason: string }[];
}

export function normalizeDeals(raw: RawDeal[], month: string, updatedAt: string): NormalizeReport {
  const skipped: NormalizeReport['skipped'] = [];
  const { kept, removed } = filterAlcohol(raw);

  const seq: Record<string, number> = {};
  const yyyymm = month.replace('-', '');
  const seen = new Set<string>();
  const items: DealItem[] = [];

  for (const r of kept) {
    const promo = parsePromo(r.promo);
    if (!promo) { skipped.push({ brand: r.brand, name: r.name, reason: `지원하지 않는 행사(${r.promo})` }); continue; }
    if (!Number.isFinite(r.price) || r.price <= 0) { skipped.push({ brand: r.brand, name: r.name, reason: '가격 없음' }); continue; }
    const name = r.name.trim().replace(/\s+/g, ' ');
    const normalizedKey = normalizeKey(name);
    const dupKey = `${r.brand}|${normalizedKey}|${promo}`;
    if (seen.has(dupKey)) { skipped.push({ brand: r.brand, name, reason: '중복' }); continue; }
    seen.add(dupKey);

    seq[r.brand] = (seq[r.brand] ?? 0) + 1;
    items.push({
      id: `${r.brand}_${yyyymm}_${String(seq[r.brand]).padStart(4, '0')}`,
      brand: r.brand,
      name,
      normalizedKey,
      chosung: extractChosung(name),
      promo,
      category: mapCategory(r.sourceCategory, name),
      originalPrice: Math.round(r.price),
      unitPrice: calcUnitPrice(r.price, promo),
      discountRate: calcDiscountRate(promo),
      ...(r.isHoneyPick ? { isHoneyPick: true } : {}),
      ...(r.startDate && /^\d{4}-\d{2}-\d{2}$/.test(r.startDate) ? { startDate: r.startDate } : {}),
      ...(r.collab?.trim() ? { collab: r.collab.trim() } : {}),
      updatedAt,
    });
  }

  // 안전장치: 필터 이후에도 주류가 남아 있으면 배포 중단
  const leaked = items.filter((i) => isAlcoholOrAdult(i));
  if (leaked.length) throw new Error(`주류 품목이 데이터셋에 남아 있습니다: ${leaked.map((l) => l.name).join(', ')}`);

  return {
    dataset: { month, totalCount: items.length, items },
    removedAlcohol: removed.map(({ item, matched }) => ({ brand: item.brand, name: item.name, matched })),
    skipped,
  };
}
