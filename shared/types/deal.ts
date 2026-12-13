export type BrandCode = 'CU' | 'GS25' | 'SEVEN' | 'EMART24';
export type PromoType = '1+1' | '2+1';
export type CategoryCode = 'drink' | 'snack' | 'icecream' | 'food' | 'life';
export type MembershipType = 'NONE' | 'SKT' | 'KT' | 'LGU';

export interface DealItem {
  id: string; // 예: "CU_202612_0042"
  brand: BrandCode;
  name: string; // 표시 상품명
  normalizedKey: string; // 비교용 정규화 키
  chosung: string; // 사전 계산된 초성
  promo: PromoType;
  category: CategoryCode;
  originalPrice: number; // 1개 정상가 (원)
  unitPrice: number; // 행사 적용 개당 실질가
  discountRate: number; // 50 또는 33
  isHoneyPick?: boolean;
  /** 행사 시작일 "2026-12-14" (원천에 있을 때만). 홈 배너 '오늘 시작한 행사'에 써요 */
  startDate?: string;
  /** 콜라보 상대 (예: "짱구", 원천에 있을 때만). 비어 있어도 상품명에 '콜라보' 등이 있으면 콜라보로 봐요 */
  collab?: string;
  updatedAt: string; // "2026-12-01"
}

export interface DealDataset {
  month: string; // "2026-12"
  totalCount: number;
  items: DealItem[];
}

/** 장바구니 한 줄: 세트 단위로 담는다 (1+1 한 세트 = 2개, 2+1 한 세트 = 3개). */
export interface CartItem {
  dealId: string;
  sets: number;
  checked: boolean;
}

/** 파이프라인 입력: 편의점별 원천 데이터 한 건 (크롤러/수동 입력 공통 포맷). */
export interface RawDeal {
  brand: BrandCode;
  name: string;
  promo: string; // 원천 표기 그대로 ("1+1", "2+1", "1 + 1" 등)
  price: number;
  sourceCategory?: string;
  isHoneyPick?: boolean;
  startDate?: string; // "2026-12-14"
  collab?: string; // 콜라보 상대 이름, 모르면 "Y"
}
