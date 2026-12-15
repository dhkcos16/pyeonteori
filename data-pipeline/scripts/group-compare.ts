/**
 * 브랜드가 달라도 같은 상품이면 같은 키가 나오도록 상품명을 정규화한다.
 * 예: "코카콜라 제로 500ml", "코카-콜라 제로(500ML)" → "코카콜라제로500ml"
 */

/** 앞에 붙는 제조사명은 편의점마다 붙이기도/안 붙이기도 해서 제거 */
const MAKER_PREFIXES = [
  'cj', '농심', '오뚜기', '빙그레', '롯데', '오리온', '해태', '크라운', '동원', '매일', '남양',
  '풀무원', '삼양', '팔도', '코카콜라사', '동아오츠카', '광동', '웅진', 'hy', '정식품',
];

/** 표기 흔들림 보정 */
const ALIASES: [RegExp, string][] = [
  [/코카-콜라/g, '코카콜라'],
  [/제로슈거|제로슈가|zero/g, '제로'],
  [/밀리리터/g, 'ml'],
  [/(\d+(?:\.\d+)?)리터/g, '$1l'],
];

export function normalizeKey(name: string): string {
  // 실데이터는 "제조사)상품명" 꼴이에요. 같은 상품이라도 편의점마다 제조사 약칭이 달라서 앞의 "제조사)"는 떼요
  let s = name.normalize('NFC').toLowerCase().replace(/^[^()]{1,12}\)\s*/, '');
  for (const [re, to] of ALIASES) s = s.replace(re, to);
  s = s.replace(/[()[\]{}]/g, ' ');
  const tokens = s.split(/\s+/).filter(Boolean);
  while (tokens.length > 1 && MAKER_PREFIXES.includes(tokens[0])) tokens.shift();
  return tokens.join('').replace(/[^0-9a-z가-힣.]/g, '');
}

export function groupByKey<T extends { normalizedKey: string }>(items: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const it of items) {
    const g = map.get(it.normalizedKey);
    if (g) g.push(it);
    else map.set(it.normalizedKey, [it]);
  }
  return map;
}
