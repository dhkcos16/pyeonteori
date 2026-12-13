import type { MembershipType } from '@shared/types/deal';
import { won } from '@shared/utils/format';
import { calcMembershipDiscount } from '@shared/utils/price-calc';
import { Check } from 'lucide-react';
import { MEMBERSHIP_LABEL } from '../lib/brand';
import { cn } from '../lib/utils';
import { Card } from './ui/card';

const ALL: MembershipType[] = ['NONE', 'SKT', 'KT', 'LGU'];

interface Props {
  value: MembershipType;
  onChange: (m: MembershipType) => void;
  /** 행사가 기준 결제 예상액(통신사 할인 전) */
  payTotal: number;
}

/**
 * 통신사 멤버십 고르기: 큰 타일 4칸, 칸마다 예상 할인액, 고른 칸은 빨강 테두리+체크.
 * 통신사 이름은 글자로만 보여 줘요(로고·대표색 안 씀).
 */
export function MembershipPicker({ value, onChange, payTotal }: Props) {
  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <p className="font-display text-[15px] font-extrabold">통신사 멤버십 할인</p>
        <span className="text-xs text-muted-foreground">1,000원당 100원</span>
      </div>
      <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="통신사 멤버십">
        {ALL.map((m) => {
          const sel = value === m;
          const amt = calcMembershipDiscount(payTotal, m);
          return (
            <button key={m} type="button" role="radio" aria-checked={sel} onClick={() => onChange(m)}
              className={cn('relative flex h-[72px] flex-col items-center justify-center gap-1 rounded-xl border-2 transition-colors',
                sel ? 'border-sale bg-sale-soft' : 'border-transparent bg-muted')}>
              {sel && (
                <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-sale text-white">
                  <Check className="size-3" strokeWidth={3.2} />
                </span>
              )}
              <span className={cn('font-display text-[15px] font-extrabold', sel ? 'text-foreground' : 'text-foreground/70')}>
                {m === 'NONE' ? '없음' : MEMBERSHIP_LABEL[m]}
              </span>
              <span className={cn('text-[11px] font-semibold tabular-nums', m === 'NONE' ? 'text-muted-foreground' : 'text-sale')}>
                {m === 'NONE' ? '할인 없이' : amt > 0 ? `-${won(amt)}` : '10% 할인'}
              </span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
