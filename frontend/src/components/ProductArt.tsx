import type { ReactNode } from 'react';
import type { CategoryCode } from '@shared/types/deal';
import { productKind, type ProductKind } from '@shared/utils/product-kind';
import { cn } from '../lib/utils';

/**
 * 상품 일러스트 (직접 그린 SVG, 권리 문제 없음). 실제 상품 사진이 아니라 상품 "모양"을 보여줘요.
 * 모든 그림은 48×48 기준, 둥근 플랫 스타일.
 */
const HL = 'rgb(255 255 255 / 0.55)';

const ART: Record<ProductKind, { bg: string; svg: ReactNode }> = {
  can: { bg: '#E8F1FF', svg: <>
    <rect x="15" y="9" width="18" height="31" rx="4" fill="#3B82F6" />
    <rect x="16" y="7" width="16" height="4" rx="2" fill="#94A3B8" />
    <rect x="16" y="38" width="16" height="3" rx="1.5" fill="#94A3B8" />
    <rect x="15" y="18" width="18" height="10" fill="#1D4ED8" />
    <rect x="18" y="12" width="3" height="24" rx="1.5" fill={HL} />
  </> },
  bottle: { bg: '#E6F7F4', svg: <>
    <rect x="20" y="5" width="8" height="5" rx="1.5" fill="#EF4444" />
    <path d="M19 12c0-1 1-2 2-2h6c1 0 2 1 2 2v2c3 2 5 4 5 7v18a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V21c0-3 2-5 5-7z" fill="#A7E3D8" />
    <rect x="14" y="23" width="20" height="9" fill="#14B8A6" />
    <rect x="17" y="16" width="3" height="24" rx="1.5" fill={HL} />
  </> },
  smallBottle: { bg: '#FFF4E0', svg: <>
    <rect x="19" y="10" width="10" height="5" rx="1.5" fill="#F59E0B" />
    <path d="M18 17c0-1 1-2 2-2h8c1 0 2 1 2 2v20a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4z" fill="#FBBF24" />
    <rect x="18" y="24" width="12" height="8" fill="#F97316" />
    <rect x="20" y="18" width="2.5" height="20" rx="1.25" fill={HL} />
  </> },
  carton: { bg: '#FFF7E0', svg: <>
    <path d="M16 15l4-8h8l4 8z" fill="#FDE68A" />
    <rect x="16" y="15" width="16" height="27" rx="2" fill="#FACC15" />
    <rect x="16" y="22" width="16" height="11" fill="#FFFFFF" opacity="0.85" />
    <circle cx="24" cy="27.5" r="3.5" fill="#F59E0B" />
    <rect x="25" y="4" width="2" height="7" rx="1" fill="#60A5FA" />
  </> },
  coffee: { bg: '#F3ECE6', svg: <>
    <path d="M14 13h20l-2.5 27a3 3 0 0 1-3 2.7h-9a3 3 0 0 1-3-2.7z" fill="#E7D5C4" />
    <rect x="12" y="9" width="24" height="5" rx="2.5" fill="#8B5E3C" />
    <path d="M15.5 21h17l-1 11h-15z" fill="#A47148" />
    <rect x="18" y="16" width="2.5" height="22" rx="1.25" fill={HL} />
  </> },
  chips: { bg: '#FFF1E6', svg: <>
    <path d="M13 8h22l-2 4 2 4-1 20 1 4-2 2H15l-2-2 1-4-1-20 2-4z" fill="#F97316" />
    <ellipse cx="24" cy="25" rx="7" ry="6" fill="#FDE047" />
    <path d="M13 8h22v3H13zM13 39h22v3H13z" fill="#C2410C" />
    <rect x="16" y="14" width="2.5" height="22" rx="1.25" fill={HL} />
  </> },
  tube: { bg: '#FDECEC', svg: <>
    <rect x="16" y="8" width="16" height="34" rx="3" fill="#DC2626" />
    <rect x="15" y="6" width="18" height="4" rx="2" fill="#7F1D1D" />
    <circle cx="24" cy="24" r="5" fill="#FDE68A" />
    <rect x="18.5" y="12" width="2.5" height="27" rx="1.25" fill={HL} />
  </> },
  stickBox: { bg: '#FBEFF4', svg: <>
    <rect x="18" y="5" width="2" height="12" rx="1" fill="#D6A26B" />
    <rect x="22" y="3" width="2" height="14" rx="1" fill="#D6A26B" />
    <rect x="26" y="5" width="2" height="12" rx="1" fill="#D6A26B" />
    <rect x="18" y="5" width="2" height="7" rx="1" fill="#7C3F1D" />
    <rect x="22" y="3" width="2" height="8" rx="1" fill="#7C3F1D" />
    <rect x="26" y="5" width="2" height="7" rx="1" fill="#7C3F1D" />
    <rect x="15" y="15" width="18" height="27" rx="2.5" fill="#E11D48" />
    <rect x="15" y="25" width="18" height="6" fill="#FFFFFF" opacity="0.8" />
  </> },
  chocolate: { bg: '#F3EAE4', svg: <>
    <rect x="12" y="13" width="24" height="24" rx="3" fill="#6B3E26" />
    <path d="M12 13h12v24H15a3 3 0 0 1-3-3z" fill="#7C4A2E" />
    <path d="M18 13v24M24 13v24M30 13v24M12 21h24M12 29h24" stroke="#4A2817" strokeWidth="1.2" />
    <path d="M28 13h8v10z" fill="#E5E7EB" />
  </> },
  gummy: { bg: '#FFF4E5', svg: <>
    <path d="M13 9h22l-1 4 1 25-2 3H15l-2-3 1-25z" fill="#FDE047" opacity="0.9" />
    <circle cx="20" cy="23" r="4" fill="#EF4444" />
    <circle cx="28" cy="22" r="4" fill="#22C55E" />
    <circle cx="24" cy="30" r="4" fill="#F97316" />
    <path d="M13 9h22v3H13z" fill="#EAB308" />
  </> },
  iceBar: { bg: '#E9F8EE', svg: <>
    <rect x="21.5" y="30" width="5" height="13" rx="2.5" fill="#D6A26B" />
    <rect x="15" y="6" width="18" height="28" rx="8" fill="#86EFAC" />
    <rect x="15" y="6" width="18" height="10" rx="8" fill="#4ADE80" />
    <rect x="18.5" y="11" width="3" height="18" rx="1.5" fill={HL} />
  </> },
  iceCone: { bg: '#FFF4E8', svg: <>
    <path d="M15 20h18l-9 24z" fill="#D9A066" />
    <path d="M18 24l10 6M20 30l7-4M17 21l14 9" stroke="#B57A3D" strokeWidth="1.2" />
    <circle cx="24" cy="15" r="9" fill="#F9A8D4" />
    <circle cx="20" cy="12" r="2" fill={HL} />
    <path d="M14 18h20v3H14z" fill="#8B5E3C" />
  </> },
  iceCup: { bg: '#F2EEFF', svg: <>
    <ellipse cx="24" cy="14" rx="13" ry="4" fill="#4338CA" />
    <path d="M11 14h26l-2.5 24a3 3 0 0 1-3 2.6H16.5a3 3 0 0 1-3-2.6z" fill="#6366F1" />
    <path d="M12.5 22h23l-.8 8h-21.4z" fill="#FFFFFF" opacity="0.85" />
    <rect x="15.5" y="17" width="2.5" height="20" rx="1.25" fill={HL} />
  </> },
  iceSandwich: { bg: '#FFF2E2', svg: <>
    <path d="M8 24c3-8 11-12 20-11 6 1 10 4 12 8l-4 3 4 3c-2 4-6 7-12 8-9 1-17-3-20-11z" fill="#D9A066" />
    <path d="M12 24h24" stroke="#FFF8E7" strokeWidth="4" strokeLinecap="round" />
    <circle cx="16" cy="20" r="1.6" fill="#5B3A1E" />
    <path d="M22 17l2 2M27 16l2 2M22 30l2-2M27 31l2-2" stroke="#B57A3D" strokeWidth="1.3" />
  </> },
  cupNoodle: { bg: '#FDECEC', svg: <>
    <path d="M12 12h24l-3 29a2.5 2.5 0 0 1-2.5 2.2h-13A2.5 2.5 0 0 1 15 41z" fill="#FFFFFF" stroke="#E5E7EB" />
    <path d="M12.8 20h22.4l-1.4 13H14.2z" fill="#DC2626" />
    <rect x="10" y="8" width="28" height="5" rx="2.5" fill="#F3F4F6" stroke="#E5E7EB" />
    <path d="M19 26q2.5-3 5 0t5 0" stroke="#FDE68A" strokeWidth="1.8" fill="none" strokeLinecap="round" />
  </> },
  riceBowl: { bg: '#EEF6E8', svg: <>
    <path d="M9 22h30c0 9-6 16-15 16S9 31 9 22z" fill="#16A34A" />
    <path d="M11 22c1-5 7-9 13-9s12 4 13 9z" fill="#FFFFFF" />
    <circle cx="19" cy="18" r="1" fill="#E5E7EB" /><circle cx="26" cy="16" r="1" fill="#E5E7EB" /><circle cx="30" cy="19" r="1" fill="#E5E7EB" />
    <rect x="18" y="36" width="12" height="4" rx="2" fill="#15803D" />
  </> },
  kimbap: { bg: '#EAF5EA', svg: <>
    <path d="M24 8l16 28a3 3 0 0 1-2.6 4.5H10.6A3 3 0 0 1 8 36z" fill="#FFFFFF" stroke="#E5E7EB" />
    <path d="M14.5 29h19l3.5 6.5a2 2 0 0 1-1.8 3H12.8a2 2 0 0 1-1.8-3z" fill="#1F2937" />
    <rect x="19" y="23" width="10" height="5" rx="1.5" fill="#22C55E" opacity="0.9" />
  </> },
  lunchbox: { bg: '#FFF4E5', svg: <>
    <rect x="8" y="14" width="32" height="24" rx="4" fill="#1F2937" />
    <rect x="11" y="17" width="12" height="18" rx="2" fill="#FFFFFF" />
    <rect x="25" y="17" width="12" height="8" rx="2" fill="#F97316" />
    <rect x="25" y="27" width="12" height="8" rx="2" fill="#22C55E" />
  </> },
  sandwich: { bg: '#FFF7E6', svg: <>
    <path d="M8 34L24 12l16 22z" fill="#F5D7A1" />
    <path d="M10 31h28l2 3H8z" fill="#22C55E" />
    <path d="M12 28h24l-1.5 3h-21z" fill="#EF4444" />
  </> },
  wipes: { bg: '#E8F4FF', svg: <>
    <rect x="9" y="16" width="30" height="22" rx="6" fill="#38BDF8" />
    <rect x="17" y="20" width="14" height="6" rx="3" fill="#0EA5E9" />
    <path d="M20 21c2-6 6-6 8 0" fill="#FFFFFF" stroke="#E0F2FE" />
    <rect x="12" y="30" width="24" height="3" rx="1.5" fill={HL} />
  </> },
  battery: { bg: '#F1F5F9', svg: <>
    <rect x="13" y="10" width="9" height="30" rx="2" fill="#111827" />
    <rect x="26" y="10" width="9" height="30" rx="2" fill="#111827" />
    <rect x="13" y="10" width="9" height="10" rx="2" fill="#FACC15" />
    <rect x="26" y="10" width="9" height="10" rx="2" fill="#FACC15" />
    <rect x="16" y="7" width="3" height="3" rx="1" fill="#9CA3AF" /><rect x="29" y="7" width="3" height="3" rx="1" fill="#9CA3AF" />
  </> },
  mask: { bg: '#EEF2FF', svg: <>
    <path d="M10 20c4-3 8-4 14-4s10 1 14 4v8c-4 5-8 7-14 7s-10-2-14-7z" fill="#FFFFFF" stroke="#C7D2FE" strokeWidth="1.5" />
    <path d="M13 23h22M13 27h22" stroke="#C7D2FE" strokeWidth="1.2" />
    <path d="M10 21c-4 0-5 7 0 8M38 21c4 0 5 7 0 8" stroke="#A5B4FC" strokeWidth="1.5" fill="none" />
  </> },
  household: { bg: '#F1F5F9', svg: <>
    <path d="M12 16h24l-2 24H14z" fill="#94A3B8" />
    <path d="M18 16a6 6 0 0 1 12 0" stroke="#475569" strokeWidth="2.5" fill="none" />
    <rect x="16" y="22" width="16" height="3" rx="1.5" fill={HL} />
  </> },
};

export function ProductArt({ name, category, className }: { name: string; category: CategoryCode; className?: string }) {
  const art = ART[productKind(name, category)];
  return (
    <div className={cn('flex size-11 shrink-0 items-center justify-center rounded-lg', className)} style={{ background: art.bg }} aria-hidden>
      <svg viewBox="0 0 48 48" className="size-[82%]">{art.svg}</svg>
    </div>
  );
}

/** 전체 그림 목록 (미리보기·테스트용) */
export const PRODUCT_KINDS = Object.keys(ART) as ProductKind[];
export function ProductArtByKind({ kind, className }: { kind: ProductKind; className?: string }) {
  const art = ART[kind];
  return (
    <div className={cn('flex size-11 shrink-0 items-center justify-center rounded-lg', className)} style={{ background: art.bg }} aria-hidden>
      <svg viewBox="0 0 48 48" className="size-[82%]">{art.svg}</svg>
    </div>
  );
}
