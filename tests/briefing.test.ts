import { describe, expect, it } from 'vitest';
import { buildBriefing, koreanNumber, pickBriefingItems } from '../shared/utils/briefing';
import type { DealItem } from '../shared/types/deal';

const item = (o: Partial<DealItem>): DealItem => ({
  id: 'x', brand: 'CU', name: '상품', normalizedKey: 'k', chosung: '', promo: '1+1', category: 'drink',
  originalPrice: 1000, unitPrice: 500, discountRate: 50, updatedAt: '2026-12-01', ...o,
});

describe('koreanNumber', () => {
  it.each([[0, '영'], [1, '일'], [10, '십'], [12, '십이'], [900, '구백'], [1800, '천팔백'], [10000, '만'], [12500, '만이천오백'], [35000, '삼만오천'], [2026, '이천이십육']])('%i → %s', (n, s) => {
    expect(koreanNumber(n)).toBe(s);
  });
});

describe('pickBriefingItems', () => {
  it('1+1 꿀템을 아끼는 금액 순으로 먼저, 모자라면 일반 1+1로 채우고 2+1은 빼요', () => {
    const items = [
      item({ id: 'a', originalPrice: 1000 }),
      item({ id: 'b', originalPrice: 3000, isHoneyPick: true }),
      item({ id: 'c', originalPrice: 2000, isHoneyPick: true }),
      item({ id: 'd', originalPrice: 9000, promo: '2+1' }),
    ];
    expect(pickBriefingItems(items, 3).map((d) => d.id)).toEqual(['b', 'c', 'a']);
  });
});

describe('buildBriefing', () => {
  it('편의점 이름과 금액을 한글 발음으로 적어요', () => {
    const b = buildBriefing({ month: '2026-12', totalCount: 1, items: [item({ id: 'g', brand: 'GS25', name: '바나나우유', originalPrice: 1800, unitPrice: 900, isHoneyPick: true })] });
    expect(b.speech).toContain('십이월');
    expect(b.speech).toContain('첫째, 지에스이십오 바나나우유');
    expect(b.speech).toContain('구백원');
    expect(b.speech).toContain('꿀템 한 개를');
    expect(b.speech).toContain('천팔백원 아껴요');
    expect(b.text).toContain('1위, GS25 바나나우유. 하나에 900원꼴이고, 두 개 사면 1,800원 아껴요.');
    expect(b.itemIds).toEqual(['g']);
  });
  it('1+1이 없으면 안내 문장을 만들어요', () => {
    expect(buildBriefing({ month: '2026-01', totalCount: 0, items: [] }).text).toContain('아직 없어요');
  });
});
