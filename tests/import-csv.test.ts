import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseCsv } from '../data-pipeline/scripts/csv';
import { csvToRawDeals, parseBrand, parsePrice } from '../data-pipeline/scripts/import-csv';
import { normalizeDeals } from '../data-pipeline/scripts/normalize';

describe('CSV 파서', () => {
  it('따옴표·쉼표·BOM·CRLF', () => {
    expect(parseCsv('﻿a,b\r\n"x, y","say ""hi"""\r\n')).toEqual([['a', 'b'], ['x, y', 'say "hi"']]);
  });
  it('빈 줄은 건너뜀', () => {
    expect(parseCsv('a\n\n b \n')).toEqual([['a'], [' b ']]);
  });
});

describe('값 파싱', () => {
  it('편의점 별칭', () => {
    expect(parseBrand('세븐일레븐')).toBe('SEVEN');
    expect(parseBrand(' gs 25 ')).toBe('GS25');
    expect(parseBrand('이마트24')).toBe('EMART24');
    expect(parseBrand('미니스톱')).toBeNull();
  });
  it('가격 표기', () => {
    expect(parsePrice('2,200')).toBe(2200);
    expect(parsePrice('1700원')).toBe(1700);
  });
});

describe('CSV → RawDeal', () => {
  it('템플릿 파일이 그대로 파이프라인을 통과', () => {
    const csv = readFileSync(join(__dirname, '..', 'data-pipeline', 'input', '_template', 'deals.csv'), 'utf8');
    const { deals, errors } = csvToRawDeals(csv);
    expect(errors).toEqual([]);
    expect(deals).toHaveLength(4);
    expect(deals[0]).toMatchObject({ brand: 'CU', promo: '1+1', price: 2200, isHoneyPick: true });
    const { dataset } = normalizeDeals(deals, '2027-01', '2027-01-01');
    expect(dataset.totalCount).toBe(4);
  });
  it('이미지 열은 선택, 파이프라인은 https·images/ 경로만 통과', () => {
    const { deals } = csvToRawDeals('편의점,상품명,행사,정상가,이미지\nCU,콜라,1+1,1000,images/cola@2x.webp\nCU,사이다,1+1,1000,http://x/a.png\nCU,환타,1+1,1000,');
    expect(deals[0].image).toBe('images/cola@2x.webp');
    expect(deals[2].image).toBeUndefined();
    const { dataset } = normalizeDeals(deals, '2027-01', '2027-01-01');
    expect(dataset.items.map((i) => i.image)).toEqual(['images/cola@2x.webp', undefined, undefined]);
  });
  it('영문 머리글·열 순서 바뀜', () => {
    const { deals } = csvToRawDeals('price,name,brand,promo\n1000,콜라,CU,1+1');
    expect(deals[0]).toMatchObject({ brand: 'CU', name: '콜라', price: 1000 });
  });
  it('필수 열 누락과 잘못된 행을 알려줌', () => {
    expect(csvToRawDeals('편의점,상품명\nCU,콜라').errors[0]).toContain('promo');
    const r = csvToRawDeals('편의점,상품명,행사,정상가\n미니스톱,콜라,1+1,1000\nCU,,1+1,1000\nCU,사이다,1+1,abc\nCU,환타,1+1,1500');
    expect(r.deals.map((d) => d.name)).toEqual(['환타']);
    expect(r.errors).toHaveLength(3);
  });
});
