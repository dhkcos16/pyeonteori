import type { DealItem, MembershipType, PromoType } from '../types/deal';

export interface PromoRule {
  /** 1세트에 받는 개수 */
  receive: number;
  /** 1세트에 돈 내는 개수 */
  pay: number;
}

export const PROMO_RULES: Record<PromoType, PromoRule> = {
  '1+1': { receive: 2, pay: 1 },
  '2+1': { receive: 3, pay: 2 },
};

/** 행사 적용 개당 실질가 (반올림). 1+1 → 50%, 2+1 → 66.7% */
export function calcUnitPrice(originalPrice: number, promo: PromoType): number {
  const { receive, pay } = PROMO_RULES[promo];
  return Math.round((originalPrice * pay) / receive);
}

/** 표시용 할인율: 1+1 → 50, 2+1 → 33 */
export function calcDiscountRate(promo: PromoType): number {
  const { receive, pay } = PROMO_RULES[promo];
  return Math.floor(((receive - pay) / receive) * 100);
}

export interface SetCalc {
  quantity: number; // 수령 개수
  normalTotal: number; // 정상가 기준 금액
  payTotal: number; // 행사가 결제 금액
  promoSaving: number; // 행사 절약액
}

export function calcSets(originalPrice: number, promo: PromoType, sets: number): SetCalc {
  const { receive, pay } = PROMO_RULES[promo];
  const s = Math.max(0, Math.floor(sets));
  const normalTotal = originalPrice * receive * s;
  const payTotal = originalPrice * pay * s;
  return { quantity: receive * s, normalTotal, payTotal, promoSaving: normalTotal - payTotal };
}

/** 통신사 할인 시뮬레이션: 1,000원당 100원 (최대 10%). 실제 조건은 매장·등급에 따라 다름. */
export const MEMBERSHIP_RATE_PER_1000 = 100;

export function calcMembershipDiscount(payAmount: number, membership: MembershipType): number {
  if (membership === 'NONE' || payAmount <= 0) return 0;
  const discount = Math.floor(payAmount / 1000) * MEMBERSHIP_RATE_PER_1000;
  return Math.min(discount, Math.floor(payAmount * 0.1));
}

export interface CartLine {
  deal: Pick<DealItem, 'originalPrice' | 'promo'>;
  sets: number;
}

export interface CartTotals {
  totalSets: number;
  totalQuantity: number;
  normalTotal: number;
  promoDiscount: number;
  membershipDiscount: number;
  finalPay: number;
  totalSaved: number;
  saveRate: number; // %
}

export function calcCartTotals(lines: CartLine[], membership: MembershipType): CartTotals {
  let totalSets = 0;
  let totalQuantity = 0;
  let normalTotal = 0;
  let payTotal = 0;
  for (const { deal, sets } of lines) {
    if (sets <= 0) continue;
    const c = calcSets(deal.originalPrice, deal.promo, sets);
    totalSets += sets;
    totalQuantity += c.quantity;
    normalTotal += c.normalTotal;
    payTotal += c.payTotal;
  }
  const promoDiscount = normalTotal - payTotal;
  const membershipDiscount = calcMembershipDiscount(payTotal, membership);
  const finalPay = Math.max(0, payTotal - membershipDiscount);
  const totalSaved = promoDiscount + membershipDiscount;
  const saveRate = normalTotal > 0 ? Math.round((totalSaved / normalTotal) * 100) : 0;
  return { totalSets, totalQuantity, normalTotal, promoDiscount, membershipDiscount, finalPay, totalSaved, saveRate };
}

export interface BestPriceInfo {
  /** 이 상품이 같은 normalizedKey 그룹에서 최저가이고, 타사보다 저렴한 개당 금액 (최고가 대비) */
  cheaperBy: number;
  peers: number;
}

/**
 * normalizedKey가 같은 타 브랜드 상품 중 최저 unitPrice 상품에 배지를 붙인다.
 * 반환: dealId → 배지 정보 (최저가 상품만, 그리고 실제로 차이가 있을 때만).
 */
export function findBestPrices(items: Pick<DealItem, 'id' | 'brand' | 'normalizedKey' | 'unitPrice'>[]): Map<string, BestPriceInfo> {
  const groups = new Map<string, typeof items>();
  for (const it of items) {
    const g = groups.get(it.normalizedKey);
    if (g) g.push(it);
    else groups.set(it.normalizedKey, [it]);
  }
  const result = new Map<string, BestPriceInfo>();
  for (const group of groups.values()) {
    const brands = new Set(group.map((g) => g.brand));
    if (brands.size < 2) continue;
    const min = Math.min(...group.map((g) => g.unitPrice));
    const max = Math.max(...group.map((g) => g.unitPrice));
    if (max === min) continue;
    for (const it of group) {
      if (it.unitPrice === min) result.set(it.id, { cheaperBy: max - min, peers: group.length });
    }
  }
  return result;
}
