import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { CartItem, MembershipType } from '@shared/types/deal';

interface CartState {
  /** 이번 달 데이터셋 기준. 달이 바뀌면 지난달 장바구니는 비운다 */
  month: string | null;
  items: Record<string, CartItem>;
  favorites: string[];
  membership: MembershipType;
  syncMonth: (month: string, validIds: Set<string>) => void;
  add: (dealId: string, delta?: number) => void;
  setChecked: (dealId: string, checked: boolean) => void;
  clear: () => void;
  toggleFavorite: (dealId: string) => void;
  setMembership: (m: MembershipType) => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      month: null,
      items: {},
      favorites: [],
      membership: 'NONE',
      syncMonth: (month, validIds) =>
        set((s) => {
          if (s.month === month) {
            const items = Object.fromEntries(Object.entries(s.items).filter(([id]) => validIds.has(id)));
            return { items };
          }
          return { month, items: {}, favorites: s.favorites.filter((id) => validIds.has(id)) };
        }),
      add: (dealId, delta = 1) =>
        set((s) => {
          const cur = s.items[dealId];
          const sets = (cur?.sets ?? 0) + delta;
          const items = { ...s.items };
          if (sets <= 0) delete items[dealId];
          else items[dealId] = { dealId, sets, checked: cur?.checked ?? false };
          return { items };
        }),
      setChecked: (dealId, checked) =>
        set((s) => (s.items[dealId] ? { items: { ...s.items, [dealId]: { ...s.items[dealId], checked } } } : s)),
      clear: () => set({ items: {} }),
      toggleFavorite: (dealId) =>
        set((s) => ({
          favorites: s.favorites.includes(dealId) ? s.favorites.filter((f) => f !== dealId) : [...s.favorites, dealId],
        })),
      setMembership: (membership) => set({ membership }),
    }),
    { name: 'pyeonteori-cart-v1', storage: createJSONStorage(() => localStorage) },
  ),
);
