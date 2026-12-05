import type { BrandCode, CategoryCode, MembershipType } from '@shared/types/deal';

export const BRAND_STYLE: Record<BrandCode, { label: string; bg: string; color: string }> = {
  CU: { label: 'CU', bg: '#F3E8FF', color: '#652F8D' },
  GS25: { label: 'GS25', bg: '#E8F3FF', color: '#007CFF' },
  SEVEN: { label: '세븐일레븐', bg: '#E6F4F1', color: '#008060' },
  EMART24: { label: '이마트24', bg: '#FEF3C7', color: '#B45309' },
};
export const BRAND_ORDER: BrandCode[] = ['CU', 'GS25', 'SEVEN', 'EMART24'];

export const CATEGORY_META: Record<CategoryCode, { label: string; emoji: string }> = {
  drink: { label: '음료', emoji: '🥤' },
  snack: { label: '과자', emoji: '🍪' },
  icecream: { label: '아이스크림', emoji: '🍦' },
  food: { label: '간편식', emoji: '🍙' },
  life: { label: '생활', emoji: '🧻' },
};

export const MEMBERSHIP_LABEL: Record<MembershipType, string> = {
  NONE: '적용 안 함', SKT: 'SKT', KT: 'KT', LGU: 'LG U+',
};
