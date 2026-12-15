import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { DealDataset, RawDeal } from '../shared/types/deal';
import { isAlcoholOrAdult } from '../data-pipeline/scripts/alcohol-filter';
import { normalizeKey } from '../data-pipeline/scripts/group-compare';
import { mapCategory, normalizeDeals, parsePromo } from '../data-pipeline/scripts/normalize';

const rawDir = join(__dirname, '..', 'data-pipeline', 'raw', '2026-12');
const raw: RawDeal[] = readdirSync(rawDir).flatMap((f) => JSON.parse(readFileSync(join(rawDir, f), 'utf8')));

describe('정규화 키', () => {
  it('표기가 달라도 같은 키', () => {
    expect(normalizeKey('코카콜라 제로 500ml')).toBe('코카콜라제로500ml');
    expect(normalizeKey('코카-콜라 제로(500ML)')).toBe('코카콜라제로500ml');
    expect(normalizeKey('CJ 햇반 컵반 미역국밥')).toBe(normalizeKey('햇반 컵반 미역국밥'));
  });
});

describe('행사·카테고리 파싱', () => {
  it('행사 표기', () => {
    expect(parsePromo('1 + 1')).toBe('1+1');
    expect(parsePromo('2+1')).toBe('2+1');
    expect(parsePromo('덤증정')).toBeNull();
  });
  it('카테고리', () => {
    expect(mapCategory('아이스크림', '메로나')).toBe('icecream');
    expect(mapCategory(undefined, '농심 신라면 컵')).toBe('food');
    expect(mapCategory('젤리', '하리보')).toBe('snack');
  });
  it('상품명만으로 카테고리 추정 (실데이터 표기)', () => {
    expect(mapCategory(undefined, '2080)진지발리스치약')).toBe('life');
    expect(mapCategory(undefined, '롯데)월드콘말차160ml')).toBe('icecream');
    expect(mapCategory(undefined, '동원)보성홍차복숭아제로아이스티펫500ml')).toBe('drink');
    expect(mapCategory(undefined, '삼양)탱글바질토마토파스타')).toBe('food');
    expect(mapCategory(undefined, '오뚜기)한강라면봉지(4입)')).toBe('food');
    expect(mapCategory(undefined, '바프)카라멜치즈팝콘80g')).toBe('snack');
    expect(mapCategory(undefined, '롯데)빼빼로딸기37g')).toBe('snack');
  });
  it('꿀템 표시가 없으면 자동으로 20개 고름', () => {
    const rows: RawDeal[] = Array.from({ length: 40 }, (_, i) => ({
      brand: (['CU', 'SEVEN', 'EMART24', 'GS25'] as const)[i % 4], name: `${['콜라 500ml', '감자칩 60g', '메로나', '참치김밥'][i % 4]} ${i}`, promo: '1+1', price: 1000 + i * 100,
    }));
    const picked = normalizeDeals(rows, '2026-12', '2026-12-01').dataset.items.filter((d) => d.isHoneyPick);
    expect(picked).toHaveLength(20);
    expect(Math.max(...['CU', 'SEVEN', 'EMART24', 'GS25'].map((b) => picked.filter((d) => d.brand === b).length))).toBeLessThanOrEqual(6);
  });
});

describe('12월 샘플 데이터셋', () => {
  const { dataset, removedAlcohol } = normalizeDeals(raw, '2026-12', '2026-12-01');

  it('주류 0건 (원천에는 주류가 섞여 있음)', () => {
    expect(raw.some((r) => isAlcoholOrAdult(r))).toBe(true);
    expect(removedAlcohol.length).toBeGreaterThan(0);
    expect(dataset.items.filter((i) => isAlcoholOrAdult(i))).toHaveLength(0);
  });

  it('id 형식·고유성, totalCount 일치', () => {
    const ids = dataset.items.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => /^(CU|GS25|SEVEN|EMART24)_202612_\d{4}$/.test(id))).toBe(true);
    expect(dataset.totalCount).toBe(dataset.items.length);
  });

  it('여러 편의점 비교가 가능한 상품 그룹이 있다', () => {
    const groups = new Map<string, Set<string>>();
    for (const i of dataset.items) groups.set(i.normalizedKey, (groups.get(i.normalizedKey) ?? new Set()).add(i.brand));
    expect([...groups.values()].filter((b) => b.size > 1).length).toBeGreaterThanOrEqual(5);
  });

  it('배포된 JSON 파일에도 주류 0건', () => {
    const out: DealDataset = JSON.parse(
      readFileSync(join(__dirname, '..', 'data-pipeline', 'output', 'deals-2026-12.json'), 'utf8'),
    );
    expect(out.items.filter((i) => isAlcoholOrAdult(i))).toHaveLength(0);
    expect(out.totalCount).toBe(out.items.length);
  });
});
