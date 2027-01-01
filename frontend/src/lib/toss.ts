/**
 * 앱인토스 SDK 호출을 한곳에 모아요 (말문트기 src/lib/toss.ts 와 같은 방식).
 * 토스 앱 밖(로컬 브라우저)에서도 화면이 멈추지 않도록 모든 호출은 실패 시 대체 동작을 가져요.
 */
import {
  Accuracy,
  Analytics,
  Clipboard,
  Device,
  GetCurrentLocationPermissionError,
  openURL,
  Share,
  TossAds,
  generateHapticFeedback,
  loadFullScreenAd,
  showFullScreenAd,
} from '@apps-in-toss/web-framework';
import { config } from './config';
import { pauseAppAudio } from './sound';

export const APP_NAME = 'pyeonteori';

/* ---------------- 지표 ---------------- */

export type MetricEvent =
  | 'cart_add'
  | 'cart_checkout_preview'
  | 'receipt_shared'
  | 'app_shared'
  | 'honey_unlock'
  | 'honey_view'
  | 'search'
  | 'nearby_search'
  | 'nearby_denied'
  | 'banner_click';

export function logEvent(name: MetricEvent, params: Record<string, string | number | boolean> = {}) {
  try {
    void Analytics.log({ log_name: name, log_type: 'event', params }).catch(() => undefined);
  } catch {
    // 미지원 환경에서는 조용히 무시해요.
  }
  if (import.meta.env.DEV) console.info('[metric]', name, params);
}

/* ---------------- 햅틱 ---------------- */

type Haptic = 'tap' | 'tickWeak' | 'softMedium' | 'success';

export function haptic(type: Haptic = 'tap') {
  try {
    void generateHapticFeedback({ type }).catch(() => undefined);
  } catch {
    // 무시
  }
}

/* ---------------- 복사 ---------------- */

export async function copyText(text: string): Promise<boolean> {
  try {
    await Clipboard.setText(text);
    return true;
  } catch {
    // 토스 앱 밖이거나 권한이 없으면 브라우저 방식으로 시도해요.
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 아래 마지막 방법으로 넘어가요.
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

/* ---------------- 공유 ---------------- */

/** 공유 링크로 들어온 사람의 유입 경로를 볼 수 있게 UTM을 붙여요. */
export function buildShareDeepLink(campaign: string, medium = 'receipt'): string {
  const q = new URLSearchParams({ utm_source: 'toss_share', utm_medium: medium, utm_campaign: campaign });
  return `intoss://${APP_NAME}?${q.toString()}`;
}

export async function shareMessage(
  buildMessage: (link: string) => string,
  deepLink: string,
): Promise<'shared' | 'copied' | 'failed'> {
  let link = deepLink;
  try {
    link = await Share.createLink({ path: deepLink });
  } catch {
    // 링크 생성이 안 되면 딥링크 그대로 써요.
  }
  const message = buildMessage(link);
  try {
    await Share.sendMessage({ message });
    return 'shared';
  } catch {
    // 토스 앱 밖에서는 브라우저 공유 → 복사 순서로 시도해요.
  }
  try {
    if (navigator.share) {
      await navigator.share({ text: message });
      return 'shared';
    }
  } catch {
    // 사용자가 취소했거나 미지원
  }
  return (await copyText(message)) ? 'copied' : 'failed';
}

/* ---------------- 배너 광고 ---------------- */

let adsInitialized = false;
/** 광고 SDK 초기화가 실패하면(광고 제한·정지 포함) 이번 실행 동안 배너를 더 시도하지 않아요. */
let bannerBroken = false;

/** 배너가 이 시간 안에 그려지지 않으면 자리를 접어요. */
export const BANNER_RENDER_TIMEOUT_MS = 8_000;

/**
 * 배너를 target 에 붙여요. ENABLE_IN_APP_ADS=false 이거나 광고 그룹 ID가 없거나
 * 토스 앱 밖이면 아무것도 하지 않고 null 을 돌려줘요.
 * 광고가 없거나(노출 제한·정지 포함) 실패하면 onNoAd 를, 실제로 그려지면 onRendered 를 불러요.
 */
export function attachBanner(
  target: HTMLElement,
  onNoAd?: () => void,
  onRendered?: () => void,
): (() => void) | null {
  if (!config.ENABLE_IN_APP_ADS || !config.BANNER_AD_GROUP_ID || bannerBroken) return null;
  try {
    if (!TossAds.attachBanner.isSupported()) return null;
    if (!adsInitialized && TossAds.initialize.isSupported()) {
      adsInitialized = true;
      TossAds.initialize({
        callbacks: {
          onInitializationFailed: () => {
            bannerBroken = true;
            onNoAd?.();
          },
        },
      });
    }
    const { destroy } = TossAds.attachBanner(config.BANNER_AD_GROUP_ID, target, {
      theme: 'light',
      tone: 'grey',
      variant: 'card',
      callbacks: {
        onAdRendered: () => onRendered?.(),
        onNoFill: () => onNoAd?.(),
        onAdFailedToRender: () => onNoAd?.(),
      },
    });
    return () => {
      try {
        destroy();
      } catch {
        // 이미 정리됐으면 무시
      }
    };
  } catch {
    return null;
  }
}

/* ---------------- 보상형 광고 ---------------- */

/**
 * 광고 그룹 ID.
 * - 출시 빌드: `.env.production`의 VITE_REWARDED_AD_GROUP_ID (콘솔에서 발급받은 실광고 ID)
 * - 개발: 앱인토스 테스트용 리워드 광고 ID
 */
export const REWARDED_AD_GROUP_ID: string =
  import.meta.env.VITE_REWARDED_AD_GROUP_ID || (import.meta.env.DEV ? 'ait-ad-test-rewarded-id' : '');

function rewardedSupported(): boolean {
  if (!config.ENABLE_IN_APP_ADS || !REWARDED_AD_GROUP_ID) return false;
  try {
    return loadFullScreenAd.isSupported() && showFullScreenAd.isSupported();
  } catch {
    return false;
  }
}

export type AdState = 'idle' | 'loading' | 'loaded' | 'unavailable';

/** 광고 불러오기가 이 시간 안에 끝나지 않으면 '없음'으로 보고 무료로 열어요. */
export const REWARDED_LOAD_TIMEOUT_MS = 10_000;
/** 보여 달라고 한 뒤 이 시간 안에 광고가 뜨지 않으면 무료로 열어요. */
export const REWARDED_SHOW_TIMEOUT_MS = 8_000;
/** 불러오는 중에 버튼을 누르면 이만큼만 기다려요. */
const TAP_WAIT_MS = 3_000;

/**
 * 보상형 광고를 미리 불러오고, 끝까지 본 경우에만 보상을 줘요.
 * 광고를 불러올 수 없는 환경(토스 앱 밖, 광고 제한·정지, 네트워크 오류, 응답 없음)이면
 * 막히지 않도록 무료로 열어 줘요.
 */
export class RewardedAd {
  private state: AdState = 'idle';
  private cleanup: (() => void) | null = null;
  private loadTimer: ReturnType<typeof setTimeout> | null = null;
  private listeners = new Set<(s: AdState) => void>();

  /** 화면이 광고 상태(특히 'unavailable')를 따라가도록 구독해요. 해제 함수를 돌려줘요. */
  subscribe(fn: (s: AdState) => void): () => void {
    this.listeners.add(fn);
    fn(this.state);
    return () => this.listeners.delete(fn);
  }

  getState(): AdState {
    return this.state;
  }

  private setState(s: AdState) {
    if (this.loadTimer && s !== 'loading') {
      clearTimeout(this.loadTimer);
      this.loadTimer = null;
    }
    this.state = s;
    this.listeners.forEach((fn) => fn(s));
  }

  preload() {
    if (this.state === 'loading' || this.state === 'loaded') return;
    if (!rewardedSupported()) {
      this.setState('unavailable');
      return;
    }
    this.setState('loading');
    this.loadTimer = setTimeout(() => {
      if (this.state === 'loading') this.setState('unavailable');
    }, REWARDED_LOAD_TIMEOUT_MS);
    try {
      this.disposeLoader();
      this.cleanup = loadFullScreenAd({
        options: { adGroupId: REWARDED_AD_GROUP_ID },
        onEvent: (e) => {
          if (e.type === 'loaded') this.setState('loaded');
        },
        onError: () => {
          this.setState('unavailable');
        },
      });
    } catch {
      this.setState('unavailable');
    }
  }

  /** 불러오는 중이면 잠깐(최대 3초) 기다려요. */
  private waitForLoad(): Promise<void> {
    if (this.state !== 'loading') return Promise.resolve();
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        off();
        resolve();
      }, TAP_WAIT_MS);
      const off = this.subscribe((s) => {
        if (s === 'loading') return;
        clearTimeout(timer);
        queueMicrotask(off);
        resolve();
      });
    });
  }

  /** @returns 'rewarded' 끝까지 봄, 'free' 광고를 못 띄워 무료로 열림, 'skipped' 중간에 닫음 */
  async show(): Promise<'rewarded' | 'free' | 'skipped'> {
    await this.waitForLoad();
    if (this.state !== 'loaded') return 'free';
    return new Promise((resolve) => {
      let earned = false;
      let settled = false;
      const resumeAudio = pauseAppAudio();
      // 광고가 끝내 뜨지 않으면(응답 없음) 사용자가 멈춘 화면에 갇히지 않게 무료로 열어요.
      let showTimer: ReturnType<typeof setTimeout> | null = setTimeout(() => done('free'), REWARDED_SHOW_TIMEOUT_MS);
      const stopShowTimer = () => {
        if (showTimer) clearTimeout(showTimer);
        showTimer = null;
      };
      const done = (r: 'rewarded' | 'free' | 'skipped') => {
        if (settled) return;
        settled = true;
        stopShowTimer();
        resumeAudio();
        // 실패했으면 다시 불러도 같은 결과일 가능성이 커서 'unavailable' 로 둬요.
        this.setState(r === 'free' ? 'unavailable' : 'idle');
        resolve(r);
        if (r !== 'free') this.preload();
      };
      try {
        showFullScreenAd({
          options: { adGroupId: REWARDED_AD_GROUP_ID },
          onEvent: (e) => {
            if (e.type === 'show' || e.type === 'impression') stopShowTimer();
            if (e.type === 'userEarnedReward') {
              earned = true;
              done('rewarded');
            }
            if (e.type === 'dismissed') done(earned ? 'rewarded' : 'skipped');
            if (e.type === 'failedToShow') done('free');
          },
          onError: () => done(earned ? 'rewarded' : 'free'),
        });
      } catch {
        done('free');
      }
    });
  }

  private disposeLoader() {
    try {
      this.cleanup?.();
    } catch {
      // 무시
    }
    this.cleanup = null;
  }

  dispose() {
    this.disposeLoader();
    if (this.loadTimer) clearTimeout(this.loadTimer);
    this.loadTimer = null;
    this.listeners.clear();
  }
}

/* ---------------- 위치 ---------------- */

export type LocationResult = { lat: number; lng: number } | 'denied' | 'unavailable';

function browserLocation(): Promise<LocationResult> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve('unavailable');
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      (e) => resolve(e.code === e.PERMISSION_DENIED ? 'denied' : 'unavailable'),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  });
}

/**
 * 현재 위치를 한 번 가져와요. 사용자가 버튼을 눌렀을 때만 불러요 (진입 직후 권한 요청 금지).
 * 토스 앱: 권한이 없으면 SDK 권한 안내를 띄우고 허용되면 다시 시도해요.
 * 토스 앱 밖: 브라우저 위치 API로 대신해요.
 */
export async function getMyLocation(): Promise<LocationResult> {
  const read = async () => {
    const loc = await Device.getLocation({ accuracy: Accuracy.Balanced });
    return { lat: loc.coords.latitude, lng: loc.coords.longitude };
  };
  try {
    return await read();
  } catch (e) {
    if (e instanceof GetCurrentLocationPermissionError) {
      try {
        const r = await Device.getLocation.openPermissionDialog();
        if (r === 'allowed') return await read();
      } catch {
        // 아래에서 거절로 처리
      }
      return 'denied';
    }
  }
  return browserLocation();
}

/** 지도 등 외부 링크. 토스 앱에서는 SDK로 열고, 밖에서는 새 창으로 열어요. */
export async function openExternal(url: string) {
  try {
    await openURL(url);
    return;
  } catch {
    // 토스 앱 밖
  }
  window.open(url, '_blank', 'noopener');
}
