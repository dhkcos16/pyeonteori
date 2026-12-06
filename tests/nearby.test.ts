import { describe, expect, it } from 'vitest';
import type { DealItem } from '../shared/types/deal';
import { brandFromPlaceName, formatDistance, groupByBrand, rankDealsForBrand, walkMinutes } from '../shared/utils/nearby';

describe('장소명 → 브랜드', () => {
  it.each([
    ['CU 역삼점', 'CU'],
    ['씨유 강남대로점', 'CU'],
    ['GS25 강남역점', 'GS25'],
    ['gs 25 선릉점', 'GS25'],
    ['세븐일레븐 서초점', 'SEVEN'],
    ['7-Eleven 코엑스점', 'SEVEN'],
    ['이마트24 R역삼점', 'EMART24'],
  ])('%s → %s', (name, brand) => expect(brandFromPlaceName(name)).toBe(brand));
  it.each(['미니스톱 역삼점', 'CUBE 카페', '스토리웨이 서울역점'])('%s → null', (name) =>
    expect(brandFromPlaceName(name)).toBeNull(),
  );
});

describe('거리 표시', () => {
  it('도보 분', () => {
    expect(walkMinutes(10)).toBe(1);
    expect(walkMinutes(335)).toBe(5);
  });
  it('m / km', () => {
    expect(formatDistance(123)).toBe('120m');
    expect(formatDistance(1530)).toBe('1.5km');
  });
});

describe('브랜드별 살만한 것', () => {
  const d = (id: string, brand: DealItem['brand'], price: number, honey = false): DealItem => ({
    id, brand, name: id, normalizedKey: id, chosung: id, promo: '1+1', category: 'drink',
    originalPrice: price, unitPrice: price / 2, discountRate: 50, updatedAt: '', ...(honey ? { isHoneyPick: true } : {}),
  });
  const items = [d('a', 'CU', 1000), d('b', 'CU', 3000), d('c', 'CU', 1500, true), d('e', 'CU', 1200), d('x', 'GS25', 9000, true)];
  it('꿀템 → 최저가 → 절약액 순, 해당 브랜드만', () => {
    const best = new Map([['e', { cheaperBy: 300, peers: 2 }]]);
    expect(rankDealsForBrand(items, 'CU', best).map((i) => i.id)).toEqual(['c', 'e', 'b']);
  });
});

describe('브랜드별 묶기', () => {
  it('브랜드마다 가장 가까운 매장 + 개수, 가까운 브랜드 순', () => {
    const s = (id: string, brand: 'CU' | 'GS25', distance: number) => ({ id, brand, name: id, distance, address: '', placeUrl: '' });
    const g = groupByBrand([s('c2', 'CU', 400), s('g1', 'GS25', 150), s('c1', 'CU', 300)]);
    expect(g.map((x) => [x.brand, x.nearest.id, x.count])).toEqual([['GS25', 'g1', 1], ['CU', 'c1', 2]]);
  });
});
