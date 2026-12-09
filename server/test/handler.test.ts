import { describe, expect, it, vi } from 'vitest';
import { handle, inKorea, roundCoord, toStores, type Env } from '../src/handler';

const ORIGIN = 'https://pyeonteori.apps.tossmini.com';
const env: Env = { KAKAO_REST_API_KEY: 'k', ALLOWED_ORIGINS: `${ORIGIN},http://localhost:5173` };
const req = (q: string, origin: string | null = ORIGIN, method = 'GET') =>
  new Request(`https://x.workers.dev${q}`, { method, headers: origin ? { Origin: origin } : {} });

const kakao = (docs: object[], isEnd = true) =>
  new Response(JSON.stringify({ documents: docs, meta: { is_end: isEnd } }), { status: 200 });

describe('좌표 처리', () => {
  it('국내 범위', () => {
    expect(inKorea(37.5, 127.03)).toBe(true);
    expect(inKorea(35.68, 139.76)).toBe(false); // 도쿄
  });
  it('약 100m 단위로 뭉갬', () => expect(roundCoord(37.501234)).toBe(37.501));
});

describe('카카오 결과 → 매장', () => {
  it('4사만 남기고 거리순', () => {
    const s = toStores([
      { id: '1', place_name: 'GS25 역삼점', distance: '300', road_address_name: '서울 강남구 a' },
      { id: '2', place_name: '미니스톱 역삼점', distance: '50' },
      { id: '3', place_name: 'CU 역삼역점', distance: '120', address_name: '서울 강남구 b' },
    ]);
    expect(s.map((x) => [x.brand, x.distance])).toEqual([['CU', 120], ['GS25', 300]]);
    expect(s[0].address).toBe('서울 강남구 b');
  });
});

describe('/nearby', () => {
  it('허용 Origin: 카카오 호출(키 헤더, 편의점 카테고리, 뭉갠 좌표) 후 매장 목록', async () => {
    const fetcher = vi.fn(async () => kakao([{ id: '1', place_name: 'CU 역삼점', distance: '80' }]));
    const r = await handle(req('/nearby?lat=37.501234&lng=127.039876'), env, fetcher as unknown as typeof fetch);
    expect(r.status).toBe(200);
    expect(r.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);
    const body = (await r.json()) as { stores: { brand: string }[] };
    expect(body.stores[0].brand).toBe('CU');
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain('category_group_code=CS2');
    expect(url).toContain('y=37.501');
    expect(url).toContain('x=127.04');
    expect((init.headers as Record<string, string>).Authorization).toBe('KakaoAK k');
  });
  it('키 앞뒤 공백·줄바꿈은 지워서 보냄', async () => {
    const fetcher = vi.fn(async () => kakao([]));
    await handle(req('/nearby?lat=37.5&lng=127'), { ...env, KAKAO_REST_API_KEY: 'k\r\n' }, fetcher as unknown as typeof fetch);
    const [, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBe('KakaoAK k');
  });
  it('다음 페이지가 있으면 한 번 더 (최대 2페이지)', async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(kakao([{ id: '1', place_name: 'CU a', distance: '10' }], false))
      .mockResolvedValueOnce(kakao([{ id: '2', place_name: 'GS25 b', distance: '20' }], false));
    const r = await handle(req('/nearby?lat=37.5&lng=127'), env, fetcher as unknown as typeof fetch);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(((await r.json()) as { stores: unknown[] }).stores).toHaveLength(2);
  });
  it('허용 안 된 Origin은 403', async () => {
    const r = await handle(req('/nearby?lat=37.5&lng=127', 'https://evil.example'), env);
    expect(r.status).toBe(403);
  });
  it('잘못된 좌표 400, 키 없음 503, 카카오 실패 502', async () => {
    expect((await handle(req('/nearby?lat=abc&lng=127'), env)).status).toBe(400);
    expect((await handle(req('/nearby?lat=35.68&lng=139.7'), env)).status).toBe(400);
    expect((await handle(req('/nearby?lat=37.5&lng=127'), { ...env, KAKAO_REST_API_KEY: '' })).status).toBe(503);
    const bad = vi.fn(async () => new Response('x', { status: 401 }));
    expect((await handle(req('/nearby?lat=37.5&lng=127'), env, bad as unknown as typeof fetch)).status).toBe(502);
  });
  it('요청 제한', async () => {
    const limited: Env = { ...env, PER_CLIENT: { limit: async () => ({ success: false }) } as unknown as RateLimit };
    expect((await handle(req('/nearby?lat=37.5&lng=127'), limited)).status).toBe(429);
  });
  it('OPTIONS 사전 요청', async () => {
    const r = await handle(req('/nearby', ORIGIN, 'OPTIONS'), env);
    expect(r.status).toBe(204);
    expect(r.headers.get('Access-Control-Allow-Methods')).toContain('GET');
  });
});
