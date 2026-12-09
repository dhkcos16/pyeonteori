/**
 * 짧은 효과음 (ElevenLabs로 미리 만든 mp3, public/sounds/). 사용자가 누른 순간에만 재생하고 자동 재생은 없어요.
 * 파일이 없거나 재생이 막힌 환경에서는 조용히 넘어가요.
 */
import { useSyncExternalStore } from 'react';

export type Sfx = 'add' | 'receipt' | 'coin';
const KEY = 'pyeonteori-sound-v1';
const VOLUME: Record<Sfx, number> = { add: 0.35, receipt: 0.4, coin: 0.4 };
const cache = new Map<Sfx, HTMLAudioElement>();
const listeners = new Set<() => void>();

function readOn(): boolean {
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
}
let on = readOn();

export function soundOn() { return on; }
export function setSoundOn(v: boolean) {
  on = v;
  try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch { /* 저장 불가 환경 */ }
  listeners.forEach((l) => l());
}
export function useSoundOn() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, soundOn);
}

export function playSfx(name: Sfx) {
  if (!on || typeof Audio === 'undefined') return;
  try {
    let a = cache.get(name);
    if (!a) {
      a = new Audio(`./sounds/${name}.mp3`);
      a.preload = 'auto';
      a.volume = VOLUME[name];
      cache.set(name, a);
    }
    a.currentTime = 0;
    void a.play().catch(() => undefined);
  } catch {
    // 미지원 환경
  }
}

/** 광고가 나오는 동안 앱 소리를 멈춰요 (앱인토스 광고 정책). 효과음은 짧아서 이어 재생하지 않아요. */
export function pauseAppAudio(): () => void {
  [...cache.values()].filter((a) => !a.paused).forEach((a) => a.pause());
  return () => undefined;
}
