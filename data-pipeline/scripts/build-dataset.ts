/**
 * 사용법: npm run data -- [YYYY-MM]
 * data-pipeline/raw/<YYYY-MM>/*.json (편의점별 RawDeal[]) → output/deals-YYYY-MM.json
 * 그리고 frontend/public/data/deals-latest.json 으로 복사 (로컬 개발·번들 폴백용)
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { RawDeal } from '../../shared/types/deal';
import { normalizeDeals } from './normalize';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const rawRoot = join(root, 'data-pipeline', 'raw');
const month = process.argv[2] ?? readdirSync(rawRoot).filter((d) => /^\d{4}-\d{2}$/.test(d)).sort().at(-1);
if (!month) throw new Error('raw 데이터 폴더가 없습니다');

const raw: RawDeal[] = readdirSync(join(rawRoot, month))
  .filter((f) => f.endsWith('.json'))
  .flatMap((f) => JSON.parse(readFileSync(join(rawRoot, month, f), 'utf8')) as RawDeal[]);

const { dataset, removedAlcohol, skipped } = normalizeDeals(raw, month, `${month}-01`);
const json = JSON.stringify(dataset);

const outDir = join(root, 'data-pipeline', 'output');
const pubDir = join(root, 'frontend', 'public', 'data');
mkdirSync(outDir, { recursive: true });
mkdirSync(pubDir, { recursive: true });
writeFileSync(join(outDir, `deals-${month}.json`), json);
writeFileSync(join(pubDir, 'deals-latest.json'), json);

console.log(`[${month}] 원천 ${raw.length}건 → 배포 ${dataset.totalCount}건 (주류 제외 ${removedAlcohol.length}건, 기타 제외 ${skipped.length}건)`);
for (const r of removedAlcohol) console.log(`  - 주류 제외: [${r.brand}] ${r.name} (${r.matched.join(', ')})`);
for (const s of skipped) console.log(`  - 제외: [${s.brand}] ${s.name} — ${s.reason}`);
