const CHOSUNG_LIST = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ',
  'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
];

const HANGUL_START = 0xac00;
const HANGUL_LAST = 11171; // 0xD7A3 - 0xAC00

function compact(text: string): string {
  return text.toLowerCase().replace(/\s+/g, '');
}

/** "코카콜라 제로 500ml" → "ㅋㅋㅋㄹㅈㄹ500ml" (공백 제거, 영문 소문자화) */
export function extractChosung(text: string): string {
  return Array.from(compact(text))
    .map((ch) => {
      const code = ch.charCodeAt(0) - HANGUL_START;
      if (code >= 0 && code <= HANGUL_LAST) return CHOSUNG_LIST[Math.floor(code / 588)];
      return ch;
    })
    .join('');
}

/**
 * 상품명 부분 일치 또는 초성 일치.
 * "ㅋㄹ", "콜라", "ㅋ라"(초성·완성형 혼합)처럼 쳐도 찾는다.
 */
export function matchSearch(item: { name: string; chosung: string }, query: string): boolean {
  const q = compact(query.trim());
  if (!q) return true;
  if (compact(item.name).includes(q)) return true;
  return item.chosung.includes(extractChosung(q));
}
