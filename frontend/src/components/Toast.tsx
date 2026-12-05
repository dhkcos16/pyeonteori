import { create } from 'zustand';

const useToast = create<{ msg: string | null; t?: number; show: (m: string) => void }>((set, get) => ({
  msg: null,
  show: (msg) => {
    clearTimeout(get().t);
    set({ msg, t: window.setTimeout(() => set({ msg: null }), 2000) });
  },
}));

export const toast = (m: string) => useToast.getState().show(m);

export function Toast() {
  const msg = useToast((s) => s.msg);
  if (!msg) return null;
  return (
    <div role="status" className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-grey-900/95 px-4 py-2.5 text-[13px] font-semibold text-white shadow-lg animate-fade-up">
      {msg}
    </div>
  );
}
