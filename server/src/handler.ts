import { brandFromPlaceName, type NearbyStore } from '../../shared/utils/nearby';

export interface Env {
  KAKAO_REST_API_KEY?: string;
  ALLOWED_ORIGINS?: string;
  PER_CLIENT?: RateLimit;
  GLOBAL?: RateLimit;
}

export const KAKAO_CATEGORY_URL = 'https://dapi.kakao.com/v2/local/search/category.json';
export const RADIUS_M = 1000;
const PAGE_SIZE = 15;
const MAX_PAGES = 2;

/** 우리나라 대략 범위 밖 좌표는 받지 않아요. */
export function inKorea(lat: number, lng: number): boolean {
  return lat >= 33 && lat <= 39 && lng >= 124 && lng <= 132;
}

/** 위치를 약 100m 단위로 뭉개요 (개인정보 보호 + 캐시 적중률). */
export function roundCoord(v: number): number {
  return Math.round(v * 1000) / 1000;
}

interface KakaoDoc {
  id: string;
  place_name: string;
  address_name?: string;
  road_address_name?: string;
  place_url?: string;
  distance?: string;
}
interface KakaoResponse {
  documents?: KakaoDoc[];
  meta?: { is_end?: boolean };
}

export function toStores(docs: KakaoDoc[]): NearbyStore[] {
  const out: NearbyStore[] = [];
  for (const d of docs) {
    const brand = brandFromPlaceName(d.place_name);
    if (!brand) continue;
    out.push({
      id: d.id,
      brand,
      name: d.place_name,
      distance: Number(d.distance ?? 0) || 0,
      address: d.road_address_name || d.address_name || '',
      placeUrl: d.place_url || '',
    });
  }
  return out.sort((a, b) => a.distance - b.distance);
}

export async function searchKakao(lat: number, lng: number, key: string, fetcher: typeof fetch = fetch): Promise<NearbyStore[]> {
  const docs: KakaoDoc[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const q = new URLSearchParams({
      category_group_code: 'CS2', // 편의점
      x: String(lng),
      y: String(lat),
      radius: String(RADIUS_M),
      sort: 'distance',
      size: String(PAGE_SIZE),
      page: String(page),
    });
    const r = await fetcher(`${KAKAO_CATEGORY_URL}?${q}`, { headers: { Authorization: `KakaoAK ${key}` } });
    if (!r.ok) throw new Error(`kakao ${r.status}`);
    const body = (await r.json()) as KakaoResponse;
    docs.push(...(body.documents ?? []));
    if (body.meta?.is_end !== false) break;
  }
  return toStores(docs);
}

function cors(origin: string | null, env: Env): Record<string, string> {
  const allowed = (env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!origin || !allowed.includes(origin)) return {};
  return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, OPTIONS', Vary: 'Origin' };
}

const json = (body: unknown, status: number, headers: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers } });

export async function handle(req: Request, env: Env, fetcher: typeof fetch = fetch, cache?: Cache): Promise<Response> {
  const url = new URL(req.url);
  const h = cors(req.headers.get('Origin'), env);
  if (req.method === 'OPTIONS') return new Response(null, { status: h['Access-Control-Allow-Origin'] ? 204 : 403, headers: h });
  if (req.method !== 'GET' || url.pathname !== '/nearby') return json({ error: 'not_found' }, 404, h);
  if (!h['Access-Control-Allow-Origin']) return json({ error: 'forbidden_origin' }, 403, h);

  const lat = Number(url.searchParams.get('lat'));
  const lng = Number(url.searchParams.get('lng'));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !inKorea(lat, lng)) return json({ error: 'bad_location' }, 400, h);
  if (!env.KAKAO_REST_API_KEY) return json({ error: 'not_configured' }, 503, h);

  const ip = req.headers.get('CF-Connecting-IP') ?? 'unknown';
  if (env.PER_CLIENT && !(await env.PER_CLIENT.limit({ key: ip })).success) return json({ error: 'rate_limited' }, 429, h);
  if (env.GLOBAL && !(await env.GLOBAL.limit({ key: 'all' })).success) return json({ error: 'busy' }, 429, h);

  const rlat = roundCoord(lat);
  const rlng = roundCoord(lng);
  const cacheKey = new Request(`https://cache.pyeonteori/nearby?lat=${rlat}&lng=${rlng}`);
  const hit = await cache?.match(cacheKey);
  let stores: NearbyStore[];
  if (hit) {
    stores = (await hit.json()) as NearbyStore[];
  } else {
    try {
      stores = await searchKakao(rlat, rlng, env.KAKAO_REST_API_KEY.trim(), fetcher);
    } catch {
      return json({ error: 'upstream' }, 502, h);
    }
    await cache?.put(cacheKey, new Response(JSON.stringify(stores), { headers: { 'Cache-Control': 'max-age=600' } }));
  }
  // 좌표는 로그·저장하지 않아요.
  return json({ radius: RADIUS_M, stores }, 200, { ...h, 'Cache-Control': 'private, max-age=300' });
}
