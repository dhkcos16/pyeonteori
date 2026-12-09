import { useEffect, useRef, useState } from 'react';
import { Headphones, Pause, Play } from 'lucide-react';
import { logEvent } from '../lib/toss';
import { registerLongAudio } from '../lib/sound';
import { Button } from './ui/button';
import { Card } from './ui/card';

interface BriefingMeta { month: string; text: string; audio: string }

/** 이번 달 꿀템 음성 브리핑. 데이터 달과 맞는 음성이 있을 때만 보이고, ▶를 눌렀을 때만 재생해요. */
export function BriefingPlayer({ month }: { month: string }) {
  const [meta, setMeta] = useState<BriefingMeta | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showText, setShowText] = useState(false);
  const [duration, setDuration] = useState(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const unregister = useRef<(() => void) | null>(null);

  const bind = (a: HTMLAudioElement) => {
    a.ontimeupdate = () => setProgress(a.duration ? a.currentTime / a.duration : 0);
    a.onended = () => { setPlaying(false); setProgress(0); };
    a.onpause = () => setPlaying(false);
    a.onplay = () => setPlaying(true);
    audio.current = a;
    unregister.current?.();
    unregister.current = registerLongAudio(a);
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
    return () => { alive = false; audio.current?.pause(); unregister.current?.(); };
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
    <Card className="p-4">
      <div className="flex items-center gap-3">
        <Button size="icon" onClick={toggle} aria-label={playing ? '브리핑 일시정지' : '브리핑 듣기'} className="size-10 rounded-full">
          {playing ? <Pause className="fill-current" /> : <Play className="ml-0.5 fill-current" />}
        </Button>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-display text-[15px] font-bold tracking-tight">
            <Headphones className="size-4 text-muted-foreground" />
            {Number(month.slice(5))}월 꿀템 음성 브리핑
            {duration > 0 && <span className="font-sans text-xs font-normal text-muted-foreground tabular-nums">{mmss(duration)}</span>}
          </p>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
        </div>
        <Button variant="ghost" size="xs" onClick={() => setShowText((v) => !v)} className="text-muted-foreground">
          {showText ? '접기' : '글로 보기'}
        </Button>
      </div>
      {showText && <p className="mt-3 whitespace-pre-line border-t pt-3 text-xs leading-relaxed text-muted-foreground">{meta.text}</p>}
    </Card>
  );
}
