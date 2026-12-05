import { useMemo } from 'react';
import { calcCartTotals } from '@shared/utils/price-calc';
import { useCartStore } from '../stores/useCartStore';
import type { DealIndex } from './data';

export function useCartTotals(index: DealIndex) {
  const items = useCartStore((s) => s.items);
  const membership = useCartStore((s) => s.membership);
  return useMemo(() => {
    const lines = Object.values(items)
      .map((c) => ({ cart: c, deal: index.byId.get(c.dealId) }))
      .filter((l): l is { cart: typeof l.cart; deal: NonNullable<typeof l.deal> } => !!l.deal);
    const totals = calcCartTotals(lines.map((l) => ({ deal: l.deal, sets: l.cart.sets })), membership);
    return { lines, totals, membership };
  }, [items, membership, index]);
}
