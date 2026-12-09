/**
 * ElevenLabs로 앱 소리를 만들어요. API 키는 환경변수로만 받아요 (파일·커밋 금지).
 *
 *   npm run voice -- [YYYY-MM]   이번 달 꿀템 음성 브리핑 (매달 데이터 갱신 뒤 1회)
 *   npm run voice -- --sfx       효과음 (담기·영수증·절약) — 한 번만 만들면 돼요
 *   npm run voice -- --dry       대본만 출력 (키 없이 확인용)
 *
 * 환경변수: ELEVENLABS_API_KEY (필수), ELEVENLABS_MODEL_ID (선택), ELEVENLABS_VOICE_ID (선택, 기본 보이스만 사용 — 실존 인물·성우 복제 보이스 금지)
 * 결과: frontend/public/audio/briefing-<월>.mp3 + frontend/public/data/briefing-latest.json
 *       frontend/public/sounds/{add,receipt,coin}.mp3
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { DealDataset } from '../../shared/types/deal';
import { buildBriefing } from '../../shared/utils/briefing';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const pub = join(root, 'frontend', 'public');
const API = 'https://api.elevenlabs.io/v1';
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const sfx = args.includes('--sfx');
const key = process.env.ELEVENLABS_API_KEY?.trim();
const modelId = process.env.ELEVENLABS_MODEL_ID?.trim() || 'eleven_multilingual_v2';
const voiceId = process.env.ELEVENLABS_VOICE_ID?.trim() || '21m00Tcm4TlvDq8ikWAM';

/** 짧고 작은 소리로: 토스 안에서 거슬리지 않게 */
export const SFX: { name: string; prompt: string; seconds: number }[] = [
  { name: 'add', prompt: 'soft short pop click, cheerful UI tap sound for adding an item to a shopping cart, clean, no music', seconds: 0.5 },
  { name: 'receipt', prompt: 'short thermal receipt printer printing sound, quick paper feed, clean UI sound effect', seconds: 1.2 },
  { name: 'coin', prompt: 'bright short coin clink chime, happy savings reward UI sound, clean, no music', seconds: 0.8 },
];

async function post(path: string, body: unknown): Promise<Buffer> {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'xi-api-key': key!, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return Buffer.from(await res.arrayBuffer());
}

async function makeSfx() {
  mkdirSync(join(pub, 'sounds'), { recursive: true });
  for (const s of SFX) {
    const mp3 = await post('/sound-generation?output_format=mp3_44100_64', { text: s.prompt, duration_seconds: s.seconds, prompt_influence: 0.6 });
    writeFileSync(join(pub, 'sounds', `${s.name}.mp3`), mp3);
    console.log(`효과음 ${s.name}.mp3 (${Math.round(mp3.length / 1024)}KB)`);
  }
}

async function makeBriefing() {
  const outDir = join(root, 'data-pipeline', 'output');
  const month = args.find((a) => /^\d{4}-\d{2}$/.test(a))
    ?? readdirSync(outDir).map((f) => f.match(/^deals-(\d{4}-\d{2})\.json$/)?.[1]).filter(Boolean).sort().at(-1);
  const file = join(outDir, `deals-${month}.json`);
  if (!month || !existsSync(file)) throw new Error('먼저 npm run data 로 이번 달 데이터를 만들어 주세요');
  const dataset = JSON.parse(readFileSync(file, 'utf8')) as DealDataset;
  const b = buildBriefing(dataset);
  console.log(`[${month}] 대본 ${b.speech.length}자\n${b.speech}\n\n[화면용]\n${b.text}`);
  if (dry) return;

  const mp3 = await post(`/text-to-speech/${voiceId}?output_format=mp3_44100_64`, {
    text: b.speech,
    model_id: modelId,
    language_code: 'ko',
    voice_settings: { stability: 0.5, similarity_boost: 0.75 },
  });
  mkdirSync(join(pub, 'audio'), { recursive: true });
  const audio = `audio/briefing-${month}.mp3`;
  writeFileSync(join(pub, audio), mp3);
  writeFileSync(join(pub, 'data', 'briefing-latest.json'), JSON.stringify({ month, text: b.text, audio: `./${audio}` }));
  console.log(`음성 ${audio} (${Math.round(mp3.length / 1024)}KB) + data/briefing-latest.json`);
}

if (!dry && !key) {
  console.error('ELEVENLABS_API_KEY 환경변수가 없어요. (대본만 보려면 --dry)');
  process.exit(1);
}
await (sfx ? makeSfx() : makeBriefing());
