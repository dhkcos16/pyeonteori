import type { DealItem, PromoType } from '@shared/types/deal';
import type { BannerIconKey } from '../components/noto-icons';

/** 홈 목록을 좁혀 보는 특별 필터 (배너에서 들어와요) */
export type Spotlight = 'today' | 'fresh' | 'collab';

export type BannerAction =
  | { kind: 'spot'; spot: Spotlight }
  | { kind: 'promo'; promo: PromoType }
  | { kind: 'tab'; tab: 'honey' };

export type BannerTone = 'red' | 'violet' | 'amber' | 'emerald' | 'blue';

export interface Banner {
  id: string;
  eyebrow: string;
  title: string;
  desc: string;
  cta: string;
  icon: BannerIconKey;
  tone: BannerTone;
  action: BannerAction;
}

/** 상품명만 보고 콜라보 상품을 짐작하는 규칙 (원천에 collab 값이 없을 때) */
const COLLAB_RE = /콜라보|컬래버|콜라보레이션|협업|×|\s[xX]\s/;
export const isCollab = (d: DealItem) => !!d.collab || COLLAB_RE.test(d.name);

/** 기기 시간 기준 오늘 "YYYY-MM-DD" */
export function todayLocal(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** 최근 7일(오늘 포함) 안에 시작한 행사 */
export const isFresh = (d: DealItem, today: string) => !!d.startDate && daysBetween(d.startDate, today) >= 0 && daysBetween(d.startDate, today) < 7;

export function matchSpot(d: DealItem, spot: Spotlight, today: string): boolean {
  if (spot === 'today') return d.startDate === today;
  if (spot === 'fresh') return isFresh(d, today);
  return isCollab(d);
}

export const SPOT_LABEL: Record<Spotlight, string> = {
  today: '오늘 시작한 행사',
  fresh: '이번 주 새로 시작한 행사',
  collab: '콜라보 행사',
};

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
const firstNames = (items: DealItem[]) => {
  const names = [...new Set(items.map((i) => i.name))];
  return names.length > 1 ? `${names[0]} 외 ${names.length - 1}종` : names[0];
};

/**
 * 이번 달 데이터로 홈 배너를 만들어요. 데이터에 없는 배너는 건너뛰어요.
 * 1) 오늘의 꿀템(매일 바뀜) 2) 오늘 시작(없으면 최근 7일 새 행사) 3) 콜라보 4) 편의점별 가격 차이 5) 반값 1+1
 */
export function buildBanners(items: DealItem[], compareGroups: DealItem[][], today: string): Banner[] {
  const out: Banner[] = [];

  // 매일 바뀌는 오늘의 꿀템을 맨 앞에: 들어올 때마다 새 소식이 먼저 보이게
  const honey = items.filter((d) => d.promo === '1+1' && d.isHoneyPick);
  if (honey.length) {
    out.push({ id: 'honey', eyebrow: 'TODAY · 오늘의 꿀템', title: `오늘의 꿀템 ${honey.length}`, desc: '매일 자정 새로 골라요 · 어제와 다른 상품', cta: '꿀템 순위 보기', icon: 'honey', tone: 'emerald', action: { kind: 'tab', tab: 'honey' } });
  }

  const todays = items.filter((d) => d.startDate === today);
  const fresh = items.filter((d) => isFresh(d, today));
  if (todays.length) {
    out.push({ id: 'today', eyebrow: 'TODAY · 오늘 시작', title: `오늘 시작한 행사 ${todays.length}개`, desc: firstNames(todays), cta: '오늘 행사 보기', icon: 'fresh', tone: 'red', action: { kind: 'spot', spot: 'today' } });
  } else if (fresh.length) {
    out.push({ id: 'fresh', eyebrow: 'NEW · 새로 시작', title: `이번 주 새 행사 ${fresh.length}개`, desc: firstNames(fresh), cta: '새 행사 보기', icon: 'newTag', tone: 'red', action: { kind: 'spot', spot: 'fresh' } });
  }

  const collabs = items.filter(isCollab);
  if (collabs.length) {
    out.push({ id: 'collab', eyebrow: 'COLLAB · 콜라보', title: `한정 콜라보 행사 ${collabs.length}개`, desc: firstNames(collabs), cta: '콜라보 모아 보기', icon: 'collab', tone: 'violet', action: { kind: 'spot', spot: 'collab' } });
  }

  const top = compareGroups[0];
  if (top) {
    const gap = top[top.length - 1].unitPrice - top[0].unitPrice;
    if (gap > 0) out.push({ id: 'compare', eyebrow: 'COMPARE · 같은 상품 비교', title: `최대 ${won(gap)} 차이`, desc: `${top[0].name} · 편의점 ${new Set(top.map((i) => i.brand)).size}곳 비교`, cta: '어디가 제일 싼지 보기', icon: 'compare', tone: 'blue', action: { kind: 'tab', tab: 'honey' } });
  }

  const halves = items.filter((d) => d.promo === '1+1');
  if (halves.length) {
    out.push({ id: 'half', eyebrow: '1+1 · 반값', title: `반값 1+1 ${halves.length}개`, desc: '개당 가격이 정상가의 절반이에요', cta: '1+1만 보기', icon: 'half', tone: 'amber', action: { kind: 'promo', promo: '1+1' } });
  }

  return out.slice(0, 5);
}
