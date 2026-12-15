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

/**
 * 배너를 target 에 붙여요. ENABLE_IN_APP_ADS=false 이거나 광고 그룹 ID가 없거나
 * 토스 앱 밖이면 아무것도 하지 않고 null 을 돌려줘요.
 */
export function attachBanner(target: HTMLElement, onNoAd?: () => void): (() => void) | null {
  if (!config.ENABLE_IN_APP_ADS || !config.BANNER_AD_GROUP_ID) return null;
  try {
    if (!TossAds.attachBanner.isSupported()) return null;
    if (!adsInitialized && TossAds.initialize.isSupported()) {
      TossAds.initialize({});
      adsInitialized = true;
    }
    const { destroy } = TossAds.attachBanner(config.BANNER_AD_GROUP_ID, target, {
      theme: 'light',
      tone: 'grey',
      variant: 'card',
      callbacks: { onNoFill: () => onNoAd?.(), onAdFailedToRender: () => onNoAd?.() },
    });
    return destroy;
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

type AdState = 'idle' | 'loading' | 'loaded' | 'unavailable';

/**
 * 보상형 광고를 미리 불러오고, 끝까지 본 경우에만 보상을 줘요.
 * 광고를 불러올 수 없는 환경이면 막히지 않도록 무료로 열어 줘요.
 */
export class RewardedAd {
  private state: AdState = 'idle';
  private cleanup: (() => void) | null = null;

  preload() {
    if (this.state === 'loading' || this.state === 'loaded') return;
    if (!rewardedSupported()) {
      this.state = 'unavailable';
      return;
    }
    this.state = 'loading';
    try {
      this.cleanup?.();
      this.cleanup = loadFullScreenAd({
        options: { adGroupId: REWARDED_AD_GROUP_ID },
        onEvent: (e) => {
          if (e.type === 'loaded') this.state = 'loaded';
        },
        onError: () => {
          this.state = 'unavailable';
        },
      });
    } catch {
      this.state = 'unavailable';
    }
  }

  /** @returns 'rewarded' 끝까지 봄, 'free' 광고를 못 띄워 무료로 열림, 'skipped' 중간에 닫음 */
  show(): Promise<'rewarded' | 'free' | 'skipped'> {
    if (this.state !== 'loaded') return Promise.resolve('free');
    return new Promise((resolve) => {
      let earned = false;
      let settled = false;
      const resumeAudio = pauseAppAudio();
      const done = (r: 'rewarded' | 'free' | 'skipped') => {
        if (settled) return;
        settled = true;
        resumeAudio();
        this.state = 'idle';
        resolve(r);
        this.preload();
      };
      try {
        showFullScreenAd({
          options: { adGroupId: REWARDED_AD_GROUP_ID },
          onEvent: (e) => {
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

  dispose() {
    try {
      this.cleanup?.();
    } catch {
      // 무시
    }
    this.cleanup = null;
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
