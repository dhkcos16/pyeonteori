import { useState } from 'react';
import type { DealDataset } from '@shared/types/deal';
import { Send, Share2 } from 'lucide-react';
import { shareApp } from '../lib/share-app';
import { cn } from '../lib/utils';

/** 홈 배너 아래 한 줄 카드: "친구한테 편털이 알려주기" */
export function ShareAppCard({ dataset }: { dataset: DealDataset }) {
  const [busy, setBusy] = useState(false);
  const onClick = async () => {
    if (busy) return;
    setBusy(true);
    await shareApp(dataset, 'home');
    setBusy(false);
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="flex w-full items-center gap-3 rounded-2xl border bg-card px-4 py-3 text-left transition active:scale-[0.99] disabled:opacity-60"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sale/10 text-sale" aria-hidden>
        <Send className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">친구한테 편털이 알려주기</span>
        <span className="block truncate text-xs text-muted-foreground">같이 사면 1+1이 더 이득이에요</span>
      </span>
      <span className="shrink-0 rounded-full bg-foreground px-3 py-1.5 text-xs font-semibold text-background">{busy ? '여는 중…' : '공유'}</span>
    </button>
  );
}

/** 꿀템 TOP 카드 머리의 작은 공유 버튼 */
export function ShareHoneyButton({ dataset, className }: { dataset: DealDataset; className?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      aria-label="꿀템 TOP 친구에게 공유"
      disabled={busy}
      onClick={async () => { setBusy(true); await shareApp(dataset, 'honey'); setBusy(false); }}
      className={cn('inline-flex size-8 items-center justify-center rounded-full border disabled:opacity-60', className)}
    >
      <Share2 className="size-4" aria-hidden />
    </button>
  );
}
