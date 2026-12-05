import { describe, expect, it } from 'vitest';
import {
  calcCartTotals, calcDiscountRate, calcMembershipDiscount, calcSets, calcUnitPrice, findBestPrices,
} from '../shared/utils/price-calc';

describe('개당 실질가·할인율', () => {
  it('1+1은 절반, 2+1은 2/3 반올림', () => {
    expect(calcUnitPrice(2200, '1+1')).toBe(1100);
    expect(calcUnitPrice(2200, '2+1')).toBe(1467);
    expect(calcUnitPrice(1700, '2+1')).toBe(1133);
  });
  it('할인율 50 / 33', () => {
    expect(calcDiscountRate('1+1')).toBe(50);
    expect(calcDiscountRate('2+1')).toBe(33);
  });
});

describe('세트 계산 (설계서 4.3)', () => {
  it('1+1 1세트: 2개 수령, 정상가 ×2, 결제 ×1', () => {
    expect(calcSets(2000, '1+1', 1)).toEqual({ quantity: 2, normalTotal: 4000, payTotal: 2000, promoSaving: 2000 });
  });
  it('2+1 2세트: 6개 수령, 결제 ×4', () => {
    expect(calcSets(1500, '2+1', 2)).toEqual({ quantity: 6, normalTotal: 9000, payTotal: 6000, promoSaving: 3000 });
  });
});

describe('통신사 할인', () => {
  it('미적용은 0원', () => expect(calcMembershipDiscount(9999, 'NONE')).toBe(0));
  it('1,000원당 100원 (천원 미만 버림)', () => {
    expect(calcMembershipDiscount(4500, 'SKT')).toBe(400);
    expect(calcMembershipDiscount(999, 'KT')).toBe(0);
  });
  it('최대 10%를 넘지 않음', () => {
    expect(calcMembershipDiscount(10000, 'LGU')).toBe(1000);
  });
});

describe('장바구니 합계', () => {
  it('정상가·행사할인·통신사할인·최종액·절약률', () => {
    const t = calcCartTotals(
      [
        { deal: { originalPrice: 2200, promo: '1+1' }, sets: 1 },
        { deal: { originalPrice: 1500, promo: '2+1' }, sets: 2 },
      ],
      'SKT',
    );
    // 정상가 4400 + 9000 = 13400, 결제 2200 + 6000 = 8200
    expect(t.normalTotal).toBe(13400);
    expect(t.promoDiscount).toBe(5200);
    expect(t.membershipDiscount).toBe(800);
    expect(t.finalPay).toBe(7400);
    expect(t.totalSaved).toBe(6000);
    expect(t.saveRate).toBe(45);
    expect(t.totalSets).toBe(3);
    expect(t.totalQuantity).toBe(8);
  });
  it('빈 장바구니', () => {
    expect(calcCartTotals([], 'NONE').saveRate).toBe(0);
  });
});

describe('4사 최저가 배지', () => {
  it('같은 키의 타 브랜드 중 최저가에만 차액 배지', () => {
    const r = findBestPrices([
      { id: 'a', brand: 'CU', normalizedKey: 'k', unitPrice: 1100 },
      { id: 'b', brand: 'GS25', normalizedKey: 'k', unitPrice: 1467 },
      { id: 'c', brand: 'SEVEN', normalizedKey: 'solo', unitPrice: 500 },
    ]);
    expect(r.get('a')).toEqual({ cheaperBy: 367, peers: 2 });
    expect(r.has('b')).toBe(false);
    expect(r.has('c')).toBe(false);
  });
  it('가격이 같으면 배지 없음, 같은 브랜드끼리는 비교 안 함', () => {
    expect(findBestPrices([
      { id: 'a', brand: 'CU', normalizedKey: 'k', unitPrice: 1000 },
      { id: 'b', brand: 'GS25', normalizedKey: 'k', unitPrice: 1000 },
    ]).size).toBe(0);
    expect(findBestPrices([
      { id: 'a', brand: 'CU', normalizedKey: 'k', unitPrice: 900 },
      { id: 'b', brand: 'CU', normalizedKey: 'k', unitPrice: 1000 },
    ]).size).toBe(0);
  });
});
