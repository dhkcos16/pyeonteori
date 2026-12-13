import type { MembershipType } from '@shared/types/deal';
import { won } from '@shared/utils/format';
import { calcMembershipDiscount } from '@shared/utils/price-calc';
import { Check } from 'lucide-react';
import { MEMBERSHIP_LABEL } from '../lib/brand';
import type { CartLook } from '../lib/cart-look';
import { cn } from '../lib/utils';
import { Badge } from './ui/badge';
import { Card } from './ui/card';

const CARRIERS: MembershipType[] = ['SKT', 'KT', 'LGU'];
const ALL: MembershipType[] = ['NONE', ...CARRIERS];

interface Props {
  value: MembershipType;
  onChange: (m: MembershipType) => void;
  /** 행사가 기준 결제 예상액(통신사 할인 전) */
  payTotal: number;
  look: CartLook;
}

/** 통신사 이름은 글자로만 보여 줘요(로고·대표색 안 씀). 선택하면 편털이 강조색(빨강)으로 표시. */
export function MembershipPicker(p: Props) {
  if (p.look === 'calc') return <Tiles {...p} />;
  if (p.look === 'memo') return <Hero {...p} />;
  return <Pills {...p} />;
}

const save = (pay: number, m: MembershipType) => calcMembershipDiscount(pay, m);

/** A: 연빨강 카드 + 알약 칩, 아래 한 줄로 결과 */
function Pills({ value, onChange, payTotal }: Props) {
  const on = value !== 'NONE';
  const amount = save(payTotal, value);
  return (
    <Card className="flex flex-col gap-3 border-sale/25 bg-sale-soft p-4">
      <div className="flex items-center justify-between">
        <p className="font-display text-[15px] font-extrabold">통신사 할인 받기</p>
        <Badge variant="sale" className="font-bold">최대 10%</Badge>
      </div>
      <div className="flex gap-1.5" role="radiogroup" aria-label="통신사 멤버십">
        {ALL.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={value === m} onClick={() => onChange(m)}
            className={cn('h-10 flex-1 rounded-full border text-[13px] font-semibold transition-colors',
              value === m
                ? m === 'NONE' ? 'border-foreground bg-foreground text-background' : 'border-sale bg-sale text-white shadow-[0_4px_12px_rgba(255,59,48,0.35)]'
                : 'border-border bg-card text-foreground/70')}>
            {m === 'NONE' ? '없음' : MEMBERSHIP_LABEL[m]}
          </button>
        ))}
      </div>
      <p className={cn('text-[13px]', on ? 'font-semibold text-sale-strong' : 'text-muted-foreground')}>
        {!on ? '멤버십이 있으면 골라 주세요. 1,000원당 100원 더 빼서 계산해요.'
          : amount > 0 ? `${MEMBERSHIP_LABEL[value]} 멤버십으로 ${won(amount)} 더 아껴요`
          : `${MEMBERSHIP_LABEL[value]} 멤버십 할인(1,000원당 100원)을 넣어서 계산해요`}
      </p>
    </Card>
  );
}

/** B: 큰 타일 4칸, 칸마다 예상 할인액, 선택 칸은 빨강 테두리+체크 */
function Tiles({ value, onChange, payTotal }: Props) {
  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <p className="font-display text-[15px] font-extrabold">통신사 멤버십 할인</p>
        <span className="text-xs text-muted-foreground">1,000원당 100원</span>
      </div>
      <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="통신사 멤버십">
        {ALL.map((m) => {
          const sel = value === m;
          const amt = save(payTotal, m);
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

/** C: 빨강 그라데이션 강조 카드, 질문형 문구 + 흰 칩, 선택하면 큰 숫자 */
function Hero({ value, onChange, payTotal }: Props) {
  const on = value !== 'NONE';
  const amount = save(payTotal, value);
  return (
    <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#ff3b30_0%,#ff6a3d_100%)] p-4 text-white shadow-[0_10px_24px_rgba(255,59,48,0.28)]">
      <div className="absolute -top-8 -right-6 size-28 rounded-full bg-white/10" aria-hidden />
      <div className="relative flex items-end justify-between gap-3">
        <div>
          <p className="font-display text-[17px] font-extrabold">{on ? `${MEMBERSHIP_LABEL[value]} 멤버십 적용 중` : '통신사 멤버십 있으세요?'}</p>
          <p className="mt-0.5 text-xs text-white/85">{on ? '1,000원당 100원 빼서 계산했어요' : '고르면 1,000원당 100원 더 빼서 계산해요'}</p>
        </div>
        {on && amount > 0 && <p className="font-display text-2xl font-extrabold tabular-nums">-{won(amount)}</p>}
      </div>
      <div className="relative mt-3 grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="통신사 멤버십">
        {ALL.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={value === m} onClick={() => onChange(m)}
            className={cn('h-9 rounded-lg text-[13px] font-bold transition-colors',
              value === m ? 'bg-white text-sale-strong shadow-sm' : 'bg-white/18 text-white')}>
            {m === 'NONE' ? '없음' : MEMBERSHIP_LABEL[m]}
          </button>
        ))}
      </div>
    </div>
  );
}
