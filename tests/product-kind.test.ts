import { describe, expect, it } from 'vitest';
import { productKind } from '../shared/utils/product-kind';

describe('productKind', () => {
  it.each([
    ['몬스터 에너지 울트라 355ml', 'drink', 'can'],
    ['코카콜라 제로 500ml', 'drink', 'bottle'],
    ['제주 삼다수 500ml', 'drink', 'bottle'],
    ['빙그레 바나나맛우유 240ml', 'drink', 'carton'],
    ['셀렉스 프로핏 초코 프로틴 250ml', 'drink', 'carton'],
    ['스타벅스 카페라떼 270ml', 'drink', 'coffee'],
    ['비타500 100ml', 'drink', 'smallBottle'],
    ['프링글스 오리지널 110g', 'snack', 'tube'],
    ['포카칩 오리지널 66g', 'snack', 'chips'],
    ['롯데 빼빼로 아몬드', 'snack', 'stickBox'],
    ['허쉬 초콜릿 쿠키앤크림', 'snack', 'chocolate'],
    ['하리보 골드베렌 100g', 'snack', 'gummy'],
    ['메로나 멜론', 'icecream', 'iceBar'],
    ['월드콘 바닐라 아이스크림', 'icecream', 'iceCone'],
    ['빙그레 붕어싸만코', 'icecream', 'iceSandwich'],
    ['투게더 파인트', 'icecream', 'iceCup'],
    ['삼각김밥 전주비빔', 'food', 'kimbap'],
    ['CJ 햇반 컵반 미역국밥', 'food', 'riceBowl'],
    ['농심 신라면 컵', 'food', 'cupNoodle'],
    ['크리넥스 물티슈 휴대용', 'life', 'wipes'],
    ['에너자이저 AA 건전지 2입', 'life', 'battery'],
    ['데일리 마스크 5매', 'life', 'mask'],
    ['아무 상품', 'life', 'household'],
  ] as const)('%s → %s', (name, cat, kind) => {
    expect(productKind(name, cat)).toBe(kind);
  });
});
