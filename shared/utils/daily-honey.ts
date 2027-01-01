import type { DealItem } from '../types/deal';

/**
 * 오늘의 꿀템: 날짜(한국 시간)마다 다른 20개를 골라요.
 * - 후보: 먹거리 1+1 중 정상가 5,000원 이하 (숙취·건강 샷 제외) — 이번 달 약 1,200개
 * - 한 세트에 아끼는 돈(=정상가)이 클수록 뽑힐 확률이 높아요(가중 무작위)
 * - 어제·그제 나온 상품은 빼서, 매일 들어오면 새 상품이 보여요
 * - 같은 날이면 누구 폰에서든 같은 20개 (날짜가 씨앗)
 */

/** 숙취해소·건강 샷은 술자리 연상·약 성격이라 꿀템에서 빼요 */
export const HONEY_EXCLUDE = /숙취|컨디션|헛개|노니|슬간생|병100ml|모닝이즈백|모닝케어|천지개벽|내일N|이뮨샷|여명|상쾌환|레디큐|깨수깡|샷\d*ml|비타민|영양/;

export const isHoneyCandidate = (i: DealItem, maxPrice = 5000) =>
  i.promo === '1+1' && i.category !== 'life' && i.originalPrice <= maxPrice && !HONEY_EXCLUDE.test(i.name);

export const HONEY_DAILY_COUNT = 20;
/** 어제·그제 꿀템은 오늘 다시 안 나와요 */
const NO_REPEAT_DAYS = 2;
const PER_BRAND = 6;
const PER_CATEGORY = 6;

const KST_OFFSET_MS = 9 * 3_600_000;

/** 한국 시간 기준 오늘 "YYYY-MM-DD" (기기 시간대와 상관없이 모두 같은 날짜) */
export function kstDay(now: Date = new Date()): string {
  return new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

/** 다음 한국 자정까지 남은 밀리초 */
export function msUntilKstMidnight(now: Date = new Date()): number {
  const t = now.getTime() + KST_OFFSET_MS;
  return 86_400_000 - (((t % 86_400_000) + 86_400_000) % 86_400_000);
}

function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}

/** 문자열 → 0~1 사이 고른 난수 (FNV-1a + 섞기, 플랫폼 상관없이 같은 값) */
function hash01(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12; h = Math.imul(h, 0x297a2d39);
  h ^= h >>> 15;
  return ((h >>> 0) + 0.5) / 4_294_967_296;
}

const baseName = (i: DealItem) => i.name.replace(/^[^)]*\)/, '').replace(/\s+/g, '');

/** 하루치 뽑기: 가중 무작위 순서(아끼는 돈이 클수록 앞쪽)로 줄 세운 뒤 편의점·분류 한도를 지켜 채워요 */
function pickForDay(pool: DealItem[], day: string, total: number, exclude: Set<string>): DealItem[] {
  const keyed = pool
    .filter((i) => !exclude.has(i.id))
    // Efraimidis–Spirakis: u^(1/w) 가 큰 순서 = 무게 w 비례 무작위 추출. 지수 형태로 계산해 정밀도 유지
    .map((i) => ({ i, k: Math.log(hash01(`${day}|${i.id}`)) / Math.max(1, i.originalPrice) }))
    .sort((a, b) => b.k - a.k || a.i.id.localeCompare(b.i.id));
  const count: Record<string, number> = {};
  const names = new Set<string>();
  const out: DealItem[] = [];
  for (const { i } of keyed) {
    if (out.length >= total) break;
    if ((count[i.brand] ?? 0) >= PER_BRAND || (count[`c:${i.category}`] ?? 0) >= PER_CATEGORY) continue;
    // 같은 상품이 편의점만 달리해 두 번 나오지 않게 (제조사 머리말 "대림)" 등은 떼고 비교)
    const base = baseName(i);
    if (names.has(base)) continue;
    names.add(base);
    count[i.brand] = (count[i.brand] ?? 0) + 1;
    count[`c:${i.category}`] = (count[`c:${i.category}`] ?? 0) + 1;
    out.push(i);
  }
  // 한도 때문에 못 채웠으면 한도 없이 마저 채워요
  if (out.length < total) {
    const taken = new Set(out.map((i) => i.id));
    for (const { i } of keyed) {
      if (out.length >= total) break;
      if (!taken.has(i.id)) out.push(i);
    }
  }
  return out;
}

/**
 * 그날의 꿀템(아끼는 돈 큰 순). 매달 1일부터 하루씩 이어서 계산해야
 * "어제 본 상품 빼기"가 정확해서, 그 달 1일부터 오늘까지 차례로 뽑아요(최대 31번).
 */
export function dailyHoneyPicks(items: DealItem[], day: string, total = HONEY_DAILY_COUNT): DealItem[] {
  const pool = items.filter((i) => isHoneyCandidate(i));
  if (pool.length === 0) return [];
  const recent: DealItem[][] = [];
  let picks: DealItem[] = [];
  for (let d = `${day.slice(0, 8)}01`; d <= day; d = addDays(d, 1)) {
    const exclude = new Set(recent.flat().map((i) => i.id));
    // 후보가 적으면 반복 금지를 풀어요
    picks = pickForDay(pool, d, total, pool.length - exclude.size >= total * 2 ? exclude : new Set());
    recent.push(picks);
    if (recent.length > NO_REPEAT_DAYS) recent.shift();
  }
  return [...picks].sort((a, b) => b.originalPrice - a.originalPrice || a.name.localeCompare(b.name));
}
