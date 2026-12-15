/**
 * 사람이 정리한 행사 표(CSV)를 파이프라인 입력(RawDeal[] JSON)으로 바꿔요.
 *
 * 사용법: npm run import -- 2027-01
 *   data-pipeline/input/<YYYY-MM>/*.csv → data-pipeline/raw/<YYYY-MM>/<파일명>.json
 *
 * CSV 열 (첫 줄은 머리글, 순서 무관, 한글/영문 둘 다 됨):
 *   편의점(brand)   CU | GS25 | 세븐일레븐(SEVEN) | 이마트24(EMART24)
 *   상품명(name)
 *   행사(promo)     1+1 | 2+1
 *   정상가(price)   1개 가격, "2,200" / "2200원" 모두 됨
 *   카테고리(category)  선택. 음료·과자·아이스크림·간편식·생활 등
 *   꿀템(honey)     선택. Y / O / 1 / true 면 가성비 TOP 후보
 *   시작일(start)   선택. 행사 시작일 "2026-12-14" / "2026.12.14" / "12/14"(연도는 폴더 월 기준). 홈 배너 '오늘 시작한 행사'
 *   콜라보(collab)  선택. 콜라보 상대 이름(예: 짱구) 또는 Y. 홈 배너 '콜라보 행사'
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { BrandCode, RawDeal } from '../../shared/types/deal';
import { parseCsv } from './csv';

const HEADER: Record<string, keyof Row> = {
  편의점: 'brand', 브랜드: 'brand', brand: 'brand',
  상품명: 'name', 상품: 'name', name: 'name',
  행사: 'promo', 행사유형: 'promo', 행사종류: 'promo', promo: 'promo',
  정상가: 'price', 가격: 'price', price: 'price',
  카테고리: 'category', 분류: 'category', category: 'category',
  꿀템: 'honey', 추천: 'honey', honey: 'honey',
  시작일: 'start', 행사시작일: 'start', 시작: 'start', start: 'start', startdate: 'start',
  콜라보: 'collab', 협업: 'collab', collab: 'collab',
};
type Row = { brand: string; name: string; promo: string; price: string; category: string; honey: string; start: string; collab: string };

const BRAND_ALIASES: Record<string, BrandCode> = {
  cu: 'CU', 씨유: 'CU',
  gs25: 'GS25', gs: 'GS25', 지에스25: 'GS25',
  seven: 'SEVEN', 세븐일레븐: 'SEVEN', 세븐: 'SEVEN', '7-eleven': 'SEVEN', '7eleven': 'SEVEN',
  emart24: 'EMART24', 이마트24: 'EMART24', 이마트: 'EMART24',
};

export function parseBrand(v: string): BrandCode | null {
  return BRAND_ALIASES[v.trim().toLowerCase().replace(/\s+/g, '')] ?? null;
}

export function parsePrice(v: string): number {
  const n = Number(v.replace(/[^\d.]/g, ''));
  return Number.isFinite(n) ? Math.round(n) : NaN;
}

/** "2026-12-14" · "2026.12.14" · "2026/12/14" · "12/14" · "12.14" → "2026-12-14". 연도가 없으면 month("2026-12")의 연도를 써요 */
export function parseDate(v: string, month?: string): string | null {
  const t = v.trim().replace(/\.$/, '');
  let m = t.match(/^(\d{4})[-./]\s*(\d{1,2})[-./]\s*(\d{1,2})$/);
  let y: string | undefined, mo: string, d: string;
  if (m) [, y, mo, d] = m;
  else if ((m = t.match(/^(\d{1,2})[-./]\s*(\d{1,2})$/))) { [, mo, d] = m; y = month?.slice(0, 4); }
  else return null;
  if (!y || +mo < 1 || +mo > 12 || +d < 1 || +d > 31) return null;
  return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

export interface ImportResult { deals: RawDeal[]; errors: string[] }

export function csvToRawDeals(text: string, fileLabel = 'csv', month?: string): ImportResult {
  const rows = parseCsv(text);
  const errors: string[] = [];
  if (rows.length === 0) return { deals: [], errors: [`${fileLabel}: 비어 있음`] };
  const cols = rows[0].map((h) => HEADER[h.trim().toLowerCase()] ?? HEADER[h.trim()]);
  for (const need of ['brand', 'name', 'promo', 'price'] as const) {
    if (!cols.includes(need)) errors.push(`${fileLabel}: '${need}' 열이 없어요 (머리글: ${rows[0].join(', ')})`);
  }
  if (errors.length) return { deals: [], errors };

  const deals: RawDeal[] = [];
  rows.slice(1).forEach((cells, i) => {
    const line = i + 2;
    const r = {} as Row;
    cols.forEach((k, j) => { if (k) r[k] = (cells[j] ?? '').trim(); });
    const brand = parseBrand(r.brand ?? '');
    const price = parsePrice(r.price ?? '');
    if (!brand) { errors.push(`${fileLabel}:${line} 편의점을 알 수 없어요 (${r.brand})`); return; }
    if (!r.name) { errors.push(`${fileLabel}:${line} 상품명이 비어 있어요`); return; }
    if (!(price > 0)) { errors.push(`${fileLabel}:${line} 정상가가 올바르지 않아요 (${r.price})`); return; }
    const startDate = r.start ? parseDate(r.start, month) : null;
    if (r.start && !startDate) errors.push(`${fileLabel}:${line} 시작일을 읽지 못해 비워 둘게요 (${r.start})`);
    const collab = /^(n|no|x|0|false|-)$/i.test(r.collab ?? '') ? '' : (r.collab ?? '');
    deals.push({
      brand,
      name: r.name,
      promo: r.promo ?? '',
      price,
      ...(r.category ? { sourceCategory: r.category } : {}),
      ...(/^(y|yes|o|1|true|✓|v)$/i.test(r.honey ?? '') ? { isHoneyPick: true } : {}),
      ...(startDate ? { startDate } : {}),
      ...(collab ? { collab: /^(y|yes|o|1|true|✓|v)$/i.test(collab) ? 'Y' : collab } : {}),
    });
  });
  return { deals, errors };
}

// CLI
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
  const inputRoot = join(root, 'data-pipeline', 'input');
  const month = process.argv[2] ?? readdirSync(inputRoot).filter((d) => /^\d{4}-\d{2}$/.test(d)).sort().at(-1);
  if (!month || !existsSync(join(inputRoot, month))) throw new Error(`data-pipeline/input/<YYYY-MM>/ 폴더가 없어요`);
  const outDir = join(root, 'data-pipeline', 'raw', month);
  mkdirSync(outDir, { recursive: true });
  let total = 0;
  let failed = false;
  for (const f of readdirSync(join(inputRoot, month)).filter((x) => x.toLowerCase().endsWith('.csv'))) {
    const { deals, errors } = csvToRawDeals(readFileSync(join(inputRoot, month, f), 'utf8'), f, month);
    errors.forEach((e) => console.error(`  ✗ ${e}`));
    if (errors.length) failed = true;
    writeFileSync(join(outDir, `${basename(f, '.csv')}.json`), JSON.stringify(deals, null, 1));
    console.log(`  ${f}: ${deals.length}건`);
    total += deals.length;
  }
  console.log(`[${month}] CSV → raw ${total}건${failed ? ' (오류 행은 건너뜀, 위 목록 확인)' : ''}`);
  if (failed) process.exitCode = 1;
}
