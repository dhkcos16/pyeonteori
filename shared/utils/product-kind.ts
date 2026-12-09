import type { CategoryCode } from '../types/deal';

/** 상품 일러스트 종류. 상품명에서 모양을 짐작해 고르고, 모르면 카테고리 기본 그림을 써요. */
export type ProductKind =
  | 'can' | 'bottle' | 'water' | 'carton' | 'coffee' | 'smallBottle'
  | 'chips' | 'tube' | 'stickBox' | 'chocolate' | 'gummy'
  | 'iceBar' | 'iceCone' | 'iceCup' | 'iceSandwich'
  | 'cupNoodle' | 'riceBowl' | 'kimbap' | 'lunchbox' | 'sandwich'
  | 'wipes' | 'battery' | 'mask' | 'household';

const RULES: [CategoryCode | '*', RegExp, ProductKind][] = [
  ['drink', /삼다수|생수|백산수|아이시스|평창수|에비앙|(^|\s)물(\s|$)/, 'water'],
  ['drink', /커피|라떼|아메리카노|카페|콜드브루/, 'coffee'],
  ['drink', /우유|요구르트|요거트|두유|프로틴|초코에몽|딸기맛/, 'carton'],
  ['drink', /캔|에너지|몬스터|핫식스|레드불|(250|355)\s*ml/i, 'can'],
  ['drink', /비타500|박카스|(100|120)\s*ml/i, 'smallBottle'],
  ['snack', /프링글스|칩스?통|통감자/, 'tube'],
  ['snack', /빼빼로|포키|프레첼|스틱/, 'stickBox'],
  ['snack', /초콜릿|초코바|가나|허쉬|킷캣|스니커즈|트윅스/, 'chocolate'],
  ['snack', /젤리|하리보|구미|마이쮸|캔디|사탕/, 'gummy'],
  ['icecream', /콘|월드콘|구구콘|브라보/, 'iceCone'],
  ['icecream', /싸만코|붕어|샌드|찰떡/, 'iceSandwich'],
  ['icecream', /파인트|컵|투게더|하겐다즈|나뚜루|베라|빵빠레/, 'iceCup'],
  ['food', /김밥|주먹밥/, 'kimbap'],
  ['food', /컵반|햇반|덮밥|국밥|죽/, 'riceBowl'],
  ['food', /라면|면|우동|짬뽕|컵누들|볶음면/, 'cupNoodle'],
  ['food', /도시락/, 'lunchbox'],
  ['food', /샌드위치|버거|토스트|빵/, 'sandwich'],
  ['life', /물티슈|티슈|휴지/, 'wipes'],
  ['life', /건전지|배터리/, 'battery'],
  ['life', /마스크/, 'mask'],
];

const DEFAULT: Record<CategoryCode, ProductKind> = {
  drink: 'bottle',
  snack: 'chips',
  icecream: 'iceBar',
  food: 'lunchbox',
  life: 'household',
};

export function productKind(name: string, category: CategoryCode): ProductKind {
  for (const [cat, re, kind] of RULES) if ((cat === '*' || cat === category) && re.test(name)) return kind;
  return DEFAULT[category];
}
