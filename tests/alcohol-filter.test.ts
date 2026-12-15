import { describe, expect, it } from 'vitest';
import { checkAlcohol, filterAlcohol, isAlcoholOrAdult } from '../data-pipeline/scripts/alcohol-filter';

describe('주류·성인 품목 필터', () => {
  it.each([
    '하이트 맥주 500ml', '참이슬 후레쉬', '처음처럼 소주', '레드 와인 750ml', '짐빔 하이볼 레몬',
    '국순당 쌀막걸리', '카스 프레시', '켈리 500ml', '조니워커 레드', 'Asahi Super Dry Beer', '전자담배 액상',
  ])('%s → 제외', (name) => expect(isAlcoholOrAdult({ name })).toBe(true));

  it('원천 카테고리가 주류면 상품명과 상관없이 제외', () => {
    expect(isAlcoholOrAdult({ name: '레몬 사워 캔', sourceCategory: '주류' })).toBe(true);
  });

  it.each(['코카콜라 제로 500ml', '포카칩 오리지널', '빙그레 바나나맛우유', '하겐다즈 바닐라', '드럼스틱 아이스크림'])(
    '%s → 통과',
    (name) => expect(isAlcoholOrAdult({ name, sourceCategory: '음료' })).toBe(false),
  );

  it('무알콜도 기본(보수적)은 제외, 허용 옵션에서만 통과', () => {
    const item = { name: '무알콜 칭따오 논알콜릭 330ml' };
    expect(checkAlcohol(item).excluded).toBe(true);
    expect(checkAlcohol(item, { allowNonAlcoholic: true }).excluded).toBe(false);
  });

  it('filterAlcohol은 남긴 것과 뺀 것을 나눠 준다', () => {
    const { kept, removed } = filterAlcohol([{ name: '콜라' }, { name: '소주' }]);
    expect(kept.map((k) => k.name)).toEqual(['콜라']);
    expect(removed[0].matched).toContain('소주');
  });
  it('주류 브랜드 글자를 품은 일반 상품은 통과', () => {
    for (const name of ['널담)카스테라초코', '마즈)위스카스고등어와연어_H', '바세린)립테라피스틱민트4.8g', '하이트)블랙보리펫500ml', '샤프란)냄새뺌담배냄새100ml', '오뚜기)청주식돼지김치짜글이450G'])
      expect(isAlcoholOrAdult({ name })).toBe(false);
    for (const name of ['오비)카스제로캔500ml', '하이트)테라제로캔350ml', '롯데)클라우드논알콜캔350'])
      expect(isAlcoholOrAdult({ name })).toBe(true);
  });
});
