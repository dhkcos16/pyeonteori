/**
 * ElevenLabs로 앱 소리를 만들어요. API 키는 환경변수로만 받아요 (파일·커밋 금지).
 *
 *   npm run voice       효과음 (담기·영수증·절약) — 한 번만 만들면 돼요
 *   npm run voice -- --dry   만들 효과음 목록만 출력 (키 없이 확인용)
 *
 * 환경변수: ELEVENLABS_API_KEY (필수)
 * 결과: frontend/public/sounds/{add,receipt,coin}.mp3
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const pub = join(root, 'frontend', 'public');
const API = 'https://api.elevenlabs.io/v1';
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const key = process.env.ELEVENLABS_API_KEY?.trim();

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

if (!dry && !key) {
  console.error('ELEVENLABS_API_KEY 환경변수가 없어요. (목록만 보려면 --dry)');
  process.exit(1);
}
if (dry) SFX.forEach((s) => console.log(`${s.name}: ${s.prompt} (${s.seconds}s)`));
else await makeSfx();
