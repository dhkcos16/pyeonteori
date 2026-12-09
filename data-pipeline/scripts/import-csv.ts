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
 *   이미지(image)   선택. 2x 해상도 이미지 주소(https://…) 또는 frontend/public/images/ 아래 파일(images/콜라.webp).
 *                   직접 촬영했거나 사용 허락받은 이미지만 넣으세요. 비우면 카테고리 이모지
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { BrandCode, RawDeal } from '../../shared/types/deal';
import { parseCsv } from './csv';

const HEADER: Record<string, keyof Row> = {
  편의점: 'brand', 브랜드: 'brand', brand: 'brand',
  상품명: 'name', 상품: 'name', name: 'name',
  행사: 'promo', 행사유형: 'promo', promo: 'promo',
  정상가: 'price', 가격: 'price', price: 'price',
  카테고리: 'category', 분류: 'category', category: 'category',
  꿀템: 'honey', 추천: 'honey', honey: 'honey',
  이미지: 'image', 사진: 'image', image: 'image',
};
type Row = { brand: string; name: string; promo: string; price: string; category: string; honey: string; image: string };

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

export interface ImportResult { deals: RawDeal[]; errors: string[] }

export function csvToRawDeals(text: string, fileLabel = 'csv'): ImportResult {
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
    deals.push({
      brand,
      name: r.name,
      promo: r.promo ?? '',
      price,
      ...(r.category ? { sourceCategory: r.category } : {}),
      ...(/^(y|yes|o|1|true|✓|v)$/i.test(r.honey ?? '') ? { isHoneyPick: true } : {}),
      ...(r.image ? { image: r.image } : {}),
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
    const { deals, errors } = csvToRawDeals(readFileSync(join(inputRoot, month, f), 'utf8'), f);
    errors.forEach((e) => console.error(`  ✗ ${e}`));
    if (errors.length) failed = true;
    writeFileSync(join(outDir, `${basename(f, '.csv')}.json`), JSON.stringify(deals, null, 1));
    console.log(`  ${f}: ${deals.length}건`);
    total += deals.length;
  }
  console.log(`[${month}] CSV → raw ${total}건${failed ? ' (오류 행은 건너뜀, 위 목록 확인)' : ''}`);
  if (failed) process.exitCode = 1;
}
