/**
 * 주류·담배 등 성인 품목 자동 제외 (앱인토스 '전체이용가' 유지용).
 * 원칙: 애매하면 뺀다. 오탐(무해한 상품이 빠짐)은 허용, 미탐(주류 노출)은 허용하지 않는다.
 */

/** 설계서 4.4 기본 키워드 */
export const ALCOHOL_KEYWORDS = [
  '맥주', '소주', '와인', '하이볼', '위스키', '보드카', '막걸리', '사케', '진토닉', '전통주',
  '샴페인', '리큐르', '알코올', '도수', '담배', '전자담배',
] as const;

/** 상품명에 '맥주/소주'가 안 들어가는 대표 주류 브랜드·표현 (보강용) */
export const ALCOHOL_BRAND_KEYWORDS = [
  '카스', '테라', '켈리', '하이트', '클라우드', '필라이트', '참이슬', '처음처럼', '진로', '청하',
  '백세주', '복분자', '매화수', '버드와이저', '하이네켄', '칭따오', '아사히', '기네스', '호가든',
  '스텔라', '산토리', '짐빔', '잭다니엘', '발렌타인', '조니워커', '와일드터키', '예거', '사와',
  '츄하이', '주류', '성인용', '탁주', '약주', '청주', '과실주', '칵테일주', '에일', '라거', 'ipa', '알콜',
  'beer', 'wine', 'soju', 'highball', 'whisky', 'whiskey', 'vodka', 'sake', 'tequila', 'rum',
] as const;

/** 무알콜 표현. 기본 정책(보수적)은 이것도 제외. allowNonAlcoholic=true일 때만 통과 검토. */
export const NON_ALCOHOLIC_MARKERS = ['무알콜', '무알코올', '논알콜', '논알코올', '0.0%', '제로알콜'] as const;

/**
 * 주류 키워드를 품고 있지만 주류가 아닌 상품 표현. 검사 전에 이름에서 지워요.
 * (카스테라 → '카스'·'테라', 위스카스(고양이 사료) → '카스', 하이트진로 블랙보리(보리차) → '하이트')
 */
export const SAFE_PHRASES: RegExp[] = [
  /카스테라/g, /위스카스/g, /코카스/g, /카스텔리/g, /립테라피/g, /담배냄새/g, /하이트\)?\s*(블랙보리|보리누룽지)/g, /청주식/g,
];

/** 영문 단어는 단어 경계로만 매칭 (예: 'rum'이 'drum'에 걸리지 않게) */
const ASCII_WORD = /^[a-z]+$/;

function compact(s: string): string {
  return s.normalize('NFC').toLowerCase().replace(/\s+/g, '');
}

function containsKeyword(rawText: string, keyword: string): boolean {
  if (ASCII_WORD.test(keyword)) {
    return new RegExp(`(^|[^a-z])${keyword}([^a-z]|$)`).test(rawText.toLowerCase());
  }
  return compact(rawText).includes(compact(keyword));
}

export interface AlcoholCheck {
  excluded: boolean;
  matched: string[];
}

export function checkAlcohol(
  input: { name: string; sourceCategory?: string },
  options: { allowNonAlcoholic?: boolean } = {},
): AlcoholCheck {
  const text = SAFE_PHRASES.reduce((t, re) => t.replace(re, ' '), `${input.name} ${input.sourceCategory ?? ''}`);
  const matched = [...ALCOHOL_KEYWORDS, ...ALCOHOL_BRAND_KEYWORDS].filter((k) => containsKeyword(text, k));
  const nonAlc = NON_ALCOHOLIC_MARKERS.filter((k) => containsKeyword(text, k));

  if (nonAlc.length > 0) {
    // 무알콜 맥주도 '주류 연상' 콘텐츠로 볼 수 있어 기본은 제외
    if (!options.allowNonAlcoholic) return { excluded: true, matched: [...matched, ...nonAlc] };
    // 허용 모드: 담배는 무조건 제외
    const tobacco = matched.filter((m) => m.includes('담배'));
    return { excluded: tobacco.length > 0, matched: tobacco };
  }
  return { excluded: matched.length > 0, matched };
}

export function isAlcoholOrAdult(input: { name: string; sourceCategory?: string }): boolean {
  return checkAlcohol(input).excluded;
}

export function filterAlcohol<T extends { name: string; sourceCategory?: string }>(
  items: T[],
  options: { allowNonAlcoholic?: boolean } = {},
): { kept: T[]; removed: { item: T; matched: string[] }[] } {
  const kept: T[] = [];
  const removed: { item: T; matched: string[] }[] = [];
  for (const item of items) {
    const r = checkAlcohol(item, options);
    if (r.excluded) removed.push({ item, matched: r.matched });
    else kept.push(item);
  }
  return { kept, removed };
}
