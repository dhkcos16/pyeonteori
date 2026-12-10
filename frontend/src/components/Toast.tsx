import { create } from 'zustand';

const useToast = create<{ msg: string | null; t?: number; show: (m: string) => void }>((set, get) => ({
  msg: null,
  show: (msg) => {
    clearTimeout(get().t);
    set({ msg, t: window.setTimeout(() => set({ msg: null }), 2000) });
  },
}));

export const toast = (m: string) => useToast.getState().show(m);

/** shadcn Sonner 느낌의 간단한 토스트 */
export function Toast() {
  const msg = useToast((s) => s.msg);
  if (!msg) return null;
  return (
    <div role="status" className="fixed bottom-[var(--above-nav)] left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-lg border bg-popover px-4 py-2.5 text-[13px] font-medium text-popover-foreground shadow-lg animate-fade-up">
      {msg}
    </div>
  );
}
