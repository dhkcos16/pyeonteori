import type { NearbyStore } from '@shared/utils/nearby';
export { groupByBrand, type BrandGroup } from '@shared/utils/nearby';
import { config } from './config';

export const nearbyEnabled = () => !!config.NEARBY_API_URL || config.NEARBY_DEMO;

export type NearbyError = 'rate_limited' | 'failed';

/** 화면 확인용 예시 매장 (서버 없이 개발할 때만) */
const DEMO: NearbyStore[] = [
  { id: 'd1', brand: 'GS25', name: 'GS25 예시역점', distance: 140, address: '예시 매장 (실제 위치 아님)', placeUrl: '' },
  { id: 'd2', brand: 'CU', name: 'CU 예시사거리점', distance: 260, address: '예시 매장 (실제 위치 아님)', placeUrl: '' },
  { id: 'd3', brand: 'CU', name: 'CU 예시공원점', distance: 480, address: '예시 매장 (실제 위치 아님)', placeUrl: '' },
  { id: 'd4', brand: 'SEVEN', name: '세븐일레븐 예시점', distance: 530, address: '예시 매장 (실제 위치 아님)', placeUrl: '' },
  { id: 'd5', brand: 'EMART24', name: '이마트24 예시점', distance: 870, address: '예시 매장 (실제 위치 아님)', placeUrl: '' },
];

export async function fetchNearby(lat: number, lng: number): Promise<{ stores: NearbyStore[]; demo: boolean }> {
  if (!config.NEARBY_API_URL) {
    await new Promise((r) => setTimeout(r, 300));
    return { stores: DEMO, demo: true };
  }
  const r = await fetch(`${config.NEARBY_API_URL}/nearby?lat=${lat.toFixed(5)}&lng=${lng.toFixed(5)}`);
  if (r.status === 429) throw new Error('rate_limited');
  if (!r.ok) throw new Error('failed');
  const body = (await r.json()) as { stores: NearbyStore[] };
  return { stores: body.stores ?? [], demo: false };
}
