import { describe, expect, it } from 'vitest';
import { extractChosung, matchSearch } from '../shared/utils/chosung';

const item = (name: string) => ({ name, chosung: extractChosung(name) });

describe('extractChosung', () => {
  it('한글은 초성으로, 영문·숫자는 소문자로, 공백은 제거', () => {
    expect(extractChosung('코카콜라 제로 500ml')).toBe('ㅋㅋㅋㄹㅈㄹ500ml');
    expect(extractChosung('CJ 햇반')).toBe('cjㅎㅂ');
  });
  it('쌍자음 초성', () => {
    expect(extractChosung('꼬북칩')).toBe('ㄲㅂㅊ');
  });
  it('이미 자음인 입력은 그대로', () => {
    expect(extractChosung('ㅋㄹ')).toBe('ㅋㄹ');
  });
});

describe('matchSearch', () => {
  it('설계서 예시: ㅋㄹ, ㅁㅅㅌ, ㅂㄴㄴ', () => {
    expect(matchSearch(item('코카콜라 제로 500ml'), 'ㅋㄹ')).toBe(true);
    expect(matchSearch(item('몬스터 에너지 울트라'), 'ㅁㅅㅌ')).toBe(true);
    expect(matchSearch(item('빙그레 바나나맛우유'), 'ㅂㄴㄴ')).toBe(true);
  });
  it('상품명 부분 일치 (공백 무시, 대소문자 무시)', () => {
    expect(matchSearch(item('코카콜라 제로 500ml'), '콜라제로')).toBe(true);
    expect(matchSearch(item('CJ 햇반 컵반'), 'cj')).toBe(true);
  });
  it('초성·완성형 혼합 입력', () => {
    expect(matchSearch(item('코카콜라 제로'), 'ㅋ라')).toBe(true);
  });
  it('빈 검색어는 전부 통과, 없는 단어는 실패', () => {
    expect(matchSearch(item('포카칩'), '  ')).toBe(true);
    expect(matchSearch(item('포카칩'), 'ㅁㅅㅌ')).toBe(false);
  });
});
