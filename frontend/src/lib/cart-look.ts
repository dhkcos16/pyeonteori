import { Calculator } from 'lucide-react';

/**
 * 담은 행사 상품으로 아끼는 금액을 계산하는 화면의 이름·문구.
 * '장바구니'라고 하면 결제까지 되는 줄 알아서 '절약 계산기'로 불러요(결제 기능 없음).
 */
export const CART = {
  name: '절약 계산기',
  icon: Calculator,
  added: '절약 계산기에 넣었어요',
  empty: '계산할 상품이 없어요',
  emptyDesc: '행사 상품을 넣으면 얼마나 아끼는지, 통신사 할인까지 바로 계산해요',
  notice: '편털이에서는 결제되지 않아요. 매장에서 낼 금액을 미리 계산해 보는 곳이에요.',
} as const;
