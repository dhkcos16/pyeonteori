import { useEffect, useMemo, useState } from 'react';
import type { DealDataset, DealItem } from '@shared/types/deal';
import { findBestPrices, type BestPriceInfo } from '@shared/utils/price-calc';
import { config } from './config';

export interface DealIndex {
  dataset: DealDataset;
  byId: Map<string, DealItem>;
  best: Map<string, BestPriceInfo>;
  /** 2개 이상 편의점에서 행사 중인 상품 그룹 (개당가 오름차순) */
  compareGroups: DealItem[][];
}

export function buildIndex(dataset: DealDataset): DealIndex {
  const byId = new Map(dataset.items.map((i) => [i.id, i]));
  const best = findBestPrices(dataset.items);
  const groups = new Map<string, DealItem[]>();
  for (const it of dataset.items) groups.set(it.normalizedKey, [...(groups.get(it.normalizedKey) ?? []), it]);
  const compareGroups = [...groups.values()]
    .filter((g) => new Set(g.map((i) => i.brand)).size > 1)
    .map((g) => [...g].sort((a, b) => a.unitPrice - b.unitPrice))
    .sort((a, b) => (b[b.length - 1].unitPrice - b[0].unitPrice) - (a[a.length - 1].unitPrice - a[0].unitPrice));
  return { dataset, byId, best, compareGroups };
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

  const index = useMemo(() => (dataset ? buildIndex(dataset) : null), [dataset]);
  const retry = () => setNonce((n) => n + 1);
  if (index) return { status: 'ready', index, retry };
  if (error) return { status: 'error', message: error, retry };
  return { status: 'loading', retry };
}
