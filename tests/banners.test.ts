import { describe, expect, it } from 'vitest';
import type { DealItem } from '../shared/types/deal';
import { buildBanners, isCollab, matchSpot, todayLocal } from '../frontend/src/lib/banners';
import { parseDate } from '../data-pipeline/scripts/import-csv';

const item = (over: Partial<DealItem>): DealItem => ({
  id: 'x', brand: 'CU', name: '상품', normalizedKey: 'k', chosung: '', promo: '2+1', category: 'snack',
  originalPrice: 1500, unitPrice: 1000, discountRate: 33, updatedAt: '2026-12-01', ...over,
});

describe('홈 배너', () => {
  const today = '2026-12-14';
  it('오늘 시작한 행사가 있으면 첫 배너', () => {
    const b = buildBanners([item({ id: 'a', name: '꼬북칩', startDate: today }), item({ id: 'b', startDate: '2026-12-10' })], [], today);
    expect(b[0]).toMatchObject({ id: 'today', title: '오늘 시작한 행사 1개', desc: '꼬북칩', action: { kind: 'spot', spot: 'today' } });
  });
  it('오늘 시작이 없으면 최근 7일 새 행사', () => {
    const items = [item({ startDate: '2026-12-08' }), item({ startDate: '2026-12-07' })];
    expect(buildBanners(items, [], today)[0]).toMatchObject({ id: 'fresh', title: '이번 주 새 행사 1개' });
  });
  it('시작일·콜라보가 없으면 해당 배너를 건너뜀', () => {
    const ids = buildBanners([item({ promo: '1+1', isHoneyPick: true })], [], today).map((b) => b.id);
    expect(ids).toEqual(['honey', 'half']);
  });
  it('콜라보: 데이터 값 또는 상품명 규칙', () => {
    expect(isCollab(item({ collab: '짱구' }))).toBe(true);
    expect(isCollab(item({ name: '빙그레 X 산리오 바나나우유' }))).toBe(true);
    expect(isCollab(item({ name: '포카칩 콜라보 에디션' }))).toBe(true);
    expect(isCollab(item({ name: '몬스터 에너지 울트라 355ml' }))).toBe(false);
    expect(matchSpot(item({ collab: 'Y' }), 'collab', today)).toBe(true);
  });
  it('가격 차이 배너는 비교 그룹의 최대·최소 차이', () => {
    const g = [item({ brand: 'CU', unitPrice: 900 }), item({ brand: 'GS25', unitPrice: 1400 })];
    expect(buildBanners([], [g], today)[0]).toMatchObject({ id: 'compare', title: '최대 500원 차이', action: { kind: 'tab', tab: 'honey' } });
  });
  it('오늘 날짜 형식', () => {
    expect(todayLocal(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('CSV 시작일', () => {
  it.each([
    ['2026-12-14', '2026-12-14'], ['2026.12.4', '2026-12-04'], ['2026/1/9', '2026-01-09'], ['12/14', '2026-12-14'], ['12.3.', '2026-12-03'],
  ])('%s', (v, want) => expect(parseDate(v, '2026-12')).toBe(want));
  it('읽지 못하면 null', () => {
    expect(parseDate('다음주')).toBeNull();
    expect(parseDate('12/14')).toBeNull();
    expect(parseDate('2026-13-01')).toBeNull();
  });
});
