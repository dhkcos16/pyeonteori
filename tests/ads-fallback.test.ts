import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// 광고 SDK를 흉내 내요. 각 테스트에서 동작을 바꿔요.
const sdk = vi.hoisted(() => ({
  load: { supported: true, impl: (_p: any) => () => undefined },
  show: { supported: true, impl: (_p: any) => undefined as unknown },
}));

vi.mock('@apps-in-toss/web-framework', () => {
  const loadFullScreenAd = Object.assign((p: any) => sdk.load.impl(p), { isSupported: () => sdk.load.supported });
  const showFullScreenAd = Object.assign((p: any) => sdk.show.impl(p), { isSupported: () => sdk.show.supported });
  return { loadFullScreenAd, showFullScreenAd, TossAds: {}, Analytics: {}, Clipboard: {}, Device: {}, Share: {} };
});
vi.mock('../frontend/src/lib/config', () => ({ config: { ENABLE_IN_APP_ADS: true, BANNER_AD_GROUP_ID: 'b' } }));
vi.mock('../frontend/src/lib/sound', () => ({ pauseAppAudio: () => () => undefined }));
vi.stubEnv('VITE_REWARDED_AD_GROUP_ID', 'r');

const { RewardedAd, REWARDED_LOAD_TIMEOUT_MS, REWARDED_SHOW_TIMEOUT_MS } = await import('../frontend/src/lib/toss');

describe('광고가 막히거나 실패해도 앱은 열려요', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    sdk.load = { supported: true, impl: () => () => undefined };
    sdk.show = { supported: true, impl: () => undefined };
  });

  it('불러오기 에러(광고 제한 등) → unavailable, 누르면 무료로 열림', async () => {
    sdk.load.impl = (p) => { p.onError(new Error('blocked')); return () => undefined; };
    const ad = new RewardedAd();
    const states: string[] = [];
    ad.subscribe((s) => states.push(s));
    ad.preload();
    expect(ad.getState()).toBe('unavailable');
    expect(states).toContain('unavailable');
    await expect(ad.show()).resolves.toBe('free');
  });

  it('불러오기가 응답이 없으면 시간이 지나 unavailable', () => {
    const ad = new RewardedAd();
    ad.preload();
    expect(ad.getState()).toBe('loading');
    vi.advanceTimersByTime(REWARDED_LOAD_TIMEOUT_MS + 1);
    expect(ad.getState()).toBe('unavailable');
  });

  it('SDK 호출 자체가 throw 해도 멈추지 않음', async () => {
    sdk.load.impl = () => { throw new Error('boom'); };
    const ad = new RewardedAd();
    ad.preload();
    expect(ad.getState()).toBe('unavailable');
    await expect(ad.show()).resolves.toBe('free');
  });

  it('불러오는 중에 누르면 최대 3초 기다렸다가 무료로 열림', async () => {
    const ad = new RewardedAd();
    ad.preload();
    const p = ad.show();
    await vi.advanceTimersByTimeAsync(3_001);
    await expect(p).resolves.toBe('free');
  });

  it('보여주기에서 응답이 없으면 시간이 지나 무료로 열림', async () => {
    sdk.load.impl = (p) => { p.onEvent({ type: 'loaded' }); return () => undefined; };
    const ad = new RewardedAd();
    ad.preload();
    const p = ad.show();
    await vi.advanceTimersByTimeAsync(REWARDED_SHOW_TIMEOUT_MS + 1);
    await expect(p).resolves.toBe('free');
    expect(ad.getState()).toBe('unavailable');
  });

  it('failedToShow → 무료', async () => {
    sdk.load.impl = (p) => { p.onEvent({ type: 'loaded' }); return () => undefined; };
    sdk.show.impl = (p) => p.onEvent({ type: 'failedToShow' });
    const ad = new RewardedAd();
    ad.preload();
    await expect(ad.show()).resolves.toBe('free');
  });

  it('정상: 끝까지 보면 rewarded, 중간에 닫으면 skipped', async () => {
    sdk.load.impl = (p) => { p.onEvent({ type: 'loaded' }); return () => undefined; };
    sdk.show.impl = (p) => { p.onEvent({ type: 'show' }); p.onEvent({ type: 'userEarnedReward' }); p.onEvent({ type: 'dismissed' }); };
    const ad = new RewardedAd();
    ad.preload();
    await expect(ad.show()).resolves.toBe('rewarded');
    sdk.show.impl = (p) => { p.onEvent({ type: 'show' }); p.onEvent({ type: 'dismissed' }); };
    await expect(ad.show()).resolves.toBe('skipped');
  });
});
