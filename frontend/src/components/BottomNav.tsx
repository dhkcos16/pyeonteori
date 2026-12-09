import type { LucideIcon } from 'lucide-react';
import { cn } from '../lib/utils';

export interface NavItem {
  key: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

/** 하단 알약형 메뉴바: 아이콘만 보이고, 선택된 칸은 연회색 배경으로 강조 */
export function BottomNav({ items, active, onSelect }: { items: NavItem[]; active: string; onSelect: (key: string) => void }) {
  return (
    <nav
      aria-label="메뉴"
      className="fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 px-5 pb-[max(14px,env(safe-area-inset-bottom))]"
    >
      <div className="flex items-center gap-1 rounded-full border bg-background/95 p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.12)] backdrop-blur">
        {items.map(({ key, label, icon: Icon, badge }) => {
          const on = key === active;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelect(key)}
              aria-label={badge ? `${label} ${badge}세트` : label}
              aria-current={on ? 'page' : undefined}
              className={cn(
                'relative flex h-12 flex-1 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                on ? 'bg-muted text-foreground' : 'text-foreground/55 active:bg-muted/60',
              )}
            >
              <Icon className="size-6" strokeWidth={on ? 2.4 : 2} fill={on ? 'currentColor' : 'none'} fillOpacity={on ? 0.12 : 0} />
              {!!badge && (
                <span className="absolute top-1.5 left-1/2 ml-1.5 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] leading-4 font-semibold text-primary-foreground tabular-nums">
                  {badge > 99 ? '99+' : badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
