import { useEffect, useRef, useState } from 'react';
import { logEvent } from '../lib/toss';

interface BriefingMeta { month: string; text: string; audio: string }

/** 이번 달 꿀템 음성 브리핑. 데이터 달과 맞는 음성이 있을 때만 보이고, ▶를 눌렀을 때만 재생해요. */
export function BriefingPlayer({ month }: { month: string }) {
  const [meta, setMeta] = useState<BriefingMeta | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showText, setShowText] = useState(false);
  const [duration, setDuration] = useState(0);
  const audio = useRef<HTMLAudioElement | null>(null);

  const bind = (a: HTMLAudioElement) => {
    a.ontimeupdate = () => setProgress(a.duration ? a.currentTime / a.duration : 0);
    a.onended = () => { setPlaying(false); setProgress(0); };
    a.onpause = () => setPlaying(false);
    a.onplay = () => setPlaying(true);
    audio.current = a;
  };
  const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;

  useEffect(() => {
    let alive = true;
    fetch('./data/briefing-latest.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: BriefingMeta | null) => {
        if (!alive || d?.month !== month || !d.audio) return;
        setMeta(d);
        const a = new Audio(d.audio);
        a.preload = 'metadata';
        a.onloadedmetadata = () => alive && setDuration(a.duration || 0);
        bind(a);
      })
      .catch(() => undefined);
    return () => { alive = false; audio.current?.pause(); };
  }, [month]);

  if (!meta) return null;

  const toggle = () => {
    if (!audio.current) bind(new Audio(meta.audio));
    const a = audio.current!;
    if (a.paused) {
      void a.play().catch(() => setPlaying(false));
      logEvent('briefing_play', { month });
    } else a.pause();
  };

  return (
    <div className="card p-4">
      <div className="flex items-center gap-3">
        <button onClick={toggle} aria-label={playing ? '브리핑 일시정지' : '브리핑 듣기'}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-toss-blue text-white active:bg-toss-blue-dark">
          {playing ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" /></svg>
          )}
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-extrabold">🎧 {Number(month.slice(5))}월 꿀템 음성 브리핑{duration > 0 && <span className="ml-1 text-[11px] font-semibold text-grey-500">{mmss(duration)}</span>}</p>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-grey-100">
            <div className="h-full rounded-full bg-toss-blue transition-[width] duration-200" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
        </div>
        <button onClick={() => setShowText((v) => !v)} className="shrink-0 rounded-lg bg-grey-100 px-2.5 py-1.5 text-[11px] font-bold text-grey-700">
          {showText ? '접기' : '글로 보기'}
        </button>
      </div>
      {showText && <p className="mt-3 whitespace-pre-line text-[12px] leading-relaxed text-grey-700">{meta.text}</p>}
    </div>
  );
}
