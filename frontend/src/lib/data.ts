import { useEffect, useMemo, useState } from 'react';
import type { DealDataset, DealItem } from '@shared/types/deal';
import { findBestPrices, type BestPriceInfo } from '@shared/utils/price-calc';
import { dailyHoneyPicks, kstDay, msUntilKstMidnight } from '@shared/utils/daily-honey';
import { config } from './config';

export interface DealIndex {
  dataset: DealDataset;
  byId: Map<string, DealItem>;
  best: Map<string, BestPriceInfo>;
  /** 2개 이상 편의점에서 행사 중인 상품 그룹 (개당가 오름차순) */
  compareGroups: DealItem[][];
  /** 오늘의 꿀템 20 (아끼는 돈 큰 순). 날짜마다 바뀌어요 */
  honey: DealItem[];
  /** 꿀템을 뽑은 날짜 (한국 시간 "YYYY-MM-DD") */
  honeyDay: string;
}

export function buildIndex(raw: DealDataset, day: string = kstDay()): DealIndex {
  // 꿀템은 데이터 파일에 고정하지 않고 날짜마다 새로 뽑아요 → 매일 다른 20개
  const picks = new Set(dailyHoneyPicks(raw.items, day).map((i) => i.id));
  const items: DealItem[] = raw.items.map((i) => {
    const { isHoneyPick: _old, ...rest } = i;
    return picks.has(i.id) ? { ...rest, isHoneyPick: true } : rest;
  });
  const dataset: DealDataset = { ...raw, items };
  const byId = new Map(dataset.items.map((i) => [i.id, i]));
  const best = findBestPrices(dataset.items);
  const groups = new Map<string, DealItem[]>();
  for (const it of dataset.items) groups.set(it.normalizedKey, [...(groups.get(it.normalizedKey) ?? []), it]);
  const compareGroups = [...groups.values()]
    .filter((g) => new Set(g.map((i) => i.brand)).size > 1)
    .map((g) => [...g].sort((a, b) => a.unitPrice - b.unitPrice))
    .sort((a, b) => (b[b.length - 1].unitPrice - b[0].unitPrice) - (a[a.length - 1].unitPrice - a[0].unitPrice));
  const honey = items
    .filter((i) => i.isHoneyPick)
    .sort((a, b) => b.originalPrice - a.originalPrice || a.name.localeCompare(b.name));
  return { dataset, byId, best, compareGroups, honey, honeyDay: day };
}

type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; index: DealIndex };

export function useDeals(): State & { retry: () => void } {
  const [dataset, setDataset] = useState<DealDataset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let alive = true;
    setError(null);
    fetch(config.DATA_URL, { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d: DealDataset) => alive && setDataset(d))
      .catch((e: Error) => alive && setError(e.message));
    return () => { alive = false; };
  }, [nonce]);

  // 앱을 켜 둔 채 자정이 지나도 꿀템이 바뀌게, 한국 자정에 날짜를 다시 읽어요
  const [day, setDay] = useState(() => kstDay());
  useEffect(() => {
    const t = setTimeout(() => setDay(kstDay()), msUntilKstMidnight() + 1_000);
    return () => clearTimeout(t);
  }, [day]);
  const index = useMemo(() => (dataset ? buildIndex(dataset, day) : null), [dataset, day]);
  const retry = () => setNonce((n) => n + 1);
  if (index) return { status: 'ready', index, retry };
  if (error) return { status: 'error', message: error, retry };
  return { status: 'loading', retry };
}
