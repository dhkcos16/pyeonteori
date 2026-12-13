import { Calculator, ListChecks, NotebookPen, type LucideIcon } from 'lucide-react';

/** 시안 비교용(개발 서버 ?memo=list|calc|memo). 고른 뒤 하나만 남기고 정리해요. */
export type CartLook = 'list' | 'calc' | 'memo';

export interface CartCopy {
  name: string;
  icon: LucideIcon;
  added: string;
  empty: string;
  emptyDesc: string;
  notice: string;
}

export const CART_LOOKS: Record<CartLook, CartCopy> = {
  list: {
    name: '살 목록',
    icon: ListChecks,
    added: '살 목록에 담았어요',
    empty: '아직 살 상품이 없어요',
    emptyDesc: '살 행사 상품을 적어 두면 아끼는 금액과 통신사 할인까지 계산해 드려요',
    notice: '결제는 편의점 계산대에서 해요. 여기서는 살 것만 적어 두고 아끼는 금액을 계산해요.',
  },
  calc: {
    name: '절약 계산기',
    icon: Calculator,
    added: '절약 계산기에 넣었어요',
    empty: '계산할 상품이 없어요',
    emptyDesc: '행사 상품을 넣으면 얼마나 아끼는지, 통신사 할인까지 바로 계산해요',
    notice: '편털이에서는 결제되지 않아요. 매장에서 낼 금액을 미리 계산해 보는 곳이에요.',
  },
  memo: {
    name: '쇼핑 메모',
    icon: NotebookPen,
    added: '쇼핑 메모에 적었어요',
    empty: '쇼핑 메모가 비어 있어요',
    emptyDesc: '편의점 가기 전에 살 행사 상품을 메모해 두면 아끼는 금액을 계산해 드려요',
    notice: '메모만 하는 곳이에요. 결제는 매장에서 직접 해 주세요.',
  },
};

function readLook(): CartLook {
  try {
    const v = new URLSearchParams(location.search).get('memo');
    if (v === 'calc' || v === 'memo' || v === 'list') return v;
  } catch { /* noop */ }
  return 'list';
}

export const cartLook: CartLook = readLook();
export const CART: CartCopy = CART_LOOKS[cartLook];
