import { describe, expect, it } from 'vitest';
import type { DealItem } from '../shared/types/deal';
import { dailyHoneyPicks, kstDay, msUntilKstMidnight } from '../shared/utils/daily-honey';
import { buildIndex } from '../frontend/src/lib/data';

const BRANDS = ['CU', 'SEVEN', 'EMART24', 'GS25'] as const;
const CATS = ['drink', 'snack', 'icecream', 'food'] as const;
const items: DealItem[] = Array.from({ length: 400 }, (_, i) => ({
  id: `${BRANDS[i % 4]}_202612_${String(i).padStart(4, '0')}`, brand: BRANDS[i % 4], name: `상품${i}`, normalizedKey: `k${i}`,
  chosung: '', promo: '1+1', category: CATS[Math.floor(i / 4) % 4], originalPrice: 1000 + (i % 40) * 100,
  unitPrice: 500, discountRate: 50, updatedAt: '2026-12-01',
}));
const ids = (day: string) => dailyHoneyPicks(items, day).map((i) => i.id);

describe('오늘의 꿀템', () => {
  it('하루 20개, 같은 날은 늘 같은 결과', () => {
    expect(ids('2026-12-18')).toHaveLength(20);
    expect(ids('2026-12-18')).toEqual(ids('2026-12-18'));
  });
  it('어제·그제와 겹치지 않음 (한 달 내내)', () => {
    for (let d = 3; d <= 31; d++) {
      const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;
      const today = new Set(ids(day(d)));
      for (const prev of [...ids(day(d - 1)), ...ids(day(d - 2))]) expect(today.has(prev)).toBe(false);
    }
  });
  it('편의점·분류 한 곳에 6개까지, 아끼는 돈 큰 순', () => {
    const picks = dailyHoneyPicks(items, '2026-12-18');
    for (const b of BRANDS) expect(picks.filter((p) => p.brand === b).length).toBeLessThanOrEqual(6);
    for (const c of CATS) expect(picks.filter((p) => p.category === c).length).toBeLessThanOrEqual(6);
    expect(picks.map((p) => p.originalPrice)).toEqual([...picks.map((p) => p.originalPrice)].sort((a, b) => b - a));
  });
  it('2+1·생활용품·5천 원 초과·숙취해소제는 후보에서 빠짐', () => {
    const bad: DealItem[] = [
      { ...items[0], id: 'a', promo: '2+1' }, { ...items[0], id: 'b', category: 'life' },
      { ...items[0], id: 'c', originalPrice: 6000 }, { ...items[0], id: 'd', name: '컨디션 레이디' },
    ];
    expect(dailyHoneyPicks(bad, '2026-12-18')).toEqual([]);
  });
  it('후보가 적으면 있는 만큼, 반복 금지는 풀어요', () => {
    expect(dailyHoneyPicks(items.slice(0, 25), '2026-12-18')).toHaveLength(20);
  });
  it('한국 날짜와 자정까지 남은 시간', () => {
    expect(kstDay(new Date('2026-12-17T15:30:00Z'))).toBe('2026-12-18');
    expect(kstDay(new Date('2026-12-17T14:59:00Z'))).toBe('2026-12-17');
    expect(msUntilKstMidnight(new Date('2026-12-17T14:00:00Z'))).toBe(3_600_000);
  });
  it('buildIndex: 날짜에 맞춰 isHoneyPick을 다시 매김', () => {
    const dataset = { month: '2026-12', totalCount: items.length, items: items.map((i, n) => (n < 20 ? { ...i, isHoneyPick: true } : i)) };
    const a = buildIndex(dataset, '2026-12-18');
    const b = buildIndex(dataset, '2026-12-19');
    expect(a.honey).toHaveLength(20);
    expect(a.dataset.items.filter((i) => i.isHoneyPick)).toHaveLength(20);
    expect(a.honey.map((i) => i.id)).toEqual(ids('2026-12-18'));
    expect(b.honey.some((i) => a.honey.includes(i))).toBe(false);
  });
});

describe('오늘의 꿀템 중복', () => {
  it('같은 상품이 다른 편의점으로 두 번 나오지 않음', () => {
    const dup = items.map((i, n) => ({ ...i, name: `${n % 2 ? '대림)' : '사조)'}어묵바${Math.floor(n / 2)}` }));
    const names = dailyHoneyPicks(dup, '2026-12-18').map((i) => i.name.replace(/^[^)]*\)/, ''));
    expect(new Set(names).size).toBe(names.length);
  });
});
