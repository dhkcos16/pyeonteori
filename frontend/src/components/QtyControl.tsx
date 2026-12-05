export function QtyControl({ value, onDec, onInc, tone = 'blue' }: { value: number; onDec: () => void; onInc: () => void; tone?: 'blue' | 'grey' }) {
  const wrap = tone === 'blue' ? 'bg-toss-blue-light' : 'bg-grey-100';
  return (
    <div className={`flex items-center gap-1 rounded-xl p-1 ${wrap}`}>
      <button aria-label="한 세트 빼기" onClick={onDec} className="h-7 w-7 rounded-lg bg-white text-sm font-bold text-toss-blue-dark">−</button>
      <span className="min-w-[2.5rem] px-1 text-center text-[12px] font-extrabold text-toss-blue-dark">✓ {value}세트</span>
      <button aria-label="한 세트 더" onClick={onInc} className="h-7 w-7 rounded-lg bg-toss-blue text-sm font-bold text-white">+</button>
    </div>
  );
}
