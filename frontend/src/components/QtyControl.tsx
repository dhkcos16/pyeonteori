import { Minus, Plus } from 'lucide-react';
import { Button } from './ui/button';

export function QtyControl({ value, onDec, onInc }: { value: number; onDec: () => void; onInc: () => void }) {
  return (
    <div className="flex items-center rounded-md border bg-background shadow-xs">
      <Button variant="ghost" size="icon-xs" aria-label="한 세트 빼기" onClick={onDec}><Minus /></Button>
      <span className="min-w-[2.75rem] text-center text-xs font-semibold tabular-nums">{value}세트</span>
      <Button variant="ghost" size="icon-xs" aria-label="한 세트 더" onClick={onInc}><Plus /></Button>
    </div>
  );
}
