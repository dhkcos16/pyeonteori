import { useRef, useState, type CSSProperties } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y, Autoplay } from 'swiper/modules';
import 'swiper/css';
import { ChevronRight } from 'lucide-react';
import type { Banner, BannerTone } from '../lib/banners';
import { BANNER_ICON, NOTO_VIEWBOX } from './noto-icons';
import { cn } from '../lib/utils';

export type BannerLook = 'noir' | 'stack' | 'editorial';

const AUTOPLAY_MS = 4000;

const TONE: Record<BannerTone, { a: string; b: string; ink: string; soft: string; light: string }> = {
  red: { a: '#ff3b30', b: '#ff7a59', ink: '#e5281c', soft: '#fff0ee', light: '#ff8a80' },
  violet: { a: '#7c3aed', b: '#c084fc', ink: '#6d28d9', soft: '#f3edff', light: '#c4b5fd' },
  blue: { a: '#2563eb', b: '#60a5fa', ink: '#1d4ed8', soft: '#eef4ff', light: '#93c5fd' },
  amber: { a: '#f97316', b: '#fbbf24', ink: '#c2410c', soft: '#fff6e8', light: '#fdba74' },
  emerald: { a: '#059669', b: '#34d399', ink: '#047857', soft: '#eafaf3', light: '#6ee7b7' },
};

const pad = (n: number) => String(n).padStart(2, '0');

/** 홈 상단 배너: 자동으로 넘어가고(4초), 누르면 해당 행사로 이동해요 */
export function PromoBanners({ banners, look = 'noir', onSelect }: { banners: Banner[]; look?: BannerLook; onSelect: (b: Banner) => void }) {
  const [active, setActive] = useState(0);
  const barRef = useRef<HTMLDivElement>(null);
  if (!banners.length) return null;
  const many = banners.length > 1;
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const tone = TONE[banners[active]?.tone ?? 'red'];

  return (
    <div className={cn('relative', look === 'stack' && 'pt-[18px] pb-6')} role="region" aria-roledescription="carousel" aria-label="이번 달 행사 소식">
      {look === 'stack' && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-10" aria-hidden>
          {[0, 1, 2].map((i) => (
            <div key={i} className="absolute h-10 rounded-t-[18px] ring-1 ring-black/[0.05] transition-colors duration-500 ring-inset"
              style={{ left: `${3 + (2 - i) * 4}%`, right: `${3 + (2 - i) * 4}%`, top: i * 6, background: [tone.a, tone.light, tone.soft][i] }} />
          ))}
        </div>
      )}
      <Swiper
        modules={[Autoplay, A11y]}
        slidesPerView={1}
        spaceBetween={12}
        loop={many}
        speed={550}
        autoplay={many && !reduced ? { delay: AUTOPLAY_MS, disableOnInteraction: false, pauseOnMouseEnter: true } : false}
        onSlideChange={(s) => setActive(s.realIndex)}
        onAutoplayTimeLeft={(_s, _t, progress) => barRef.current?.style.setProperty('--p', String(1 - progress))}
        a11y={{ slideLabelMessage: '{{index}} / {{slidesLength}}' }}
        className="!-mx-2 !-mb-4 !px-2 !pb-4"
      >
        {banners.map((b) => (
          <SwiperSlide key={b.id}>
            <button type="button" onClick={() => onSelect(b)} aria-label={`${b.title}. ${b.cta}`} className="block w-full text-left">
              {look === 'noir' ? <Noir b={b} /> : look === 'stack' ? <Stack b={b} /> : <Editorial b={b} />}
            </button>
          </SwiperSlide>
        ))}
      </Swiper>

      {many && (
        <div ref={barRef} className={cn('pointer-events-none absolute z-10 flex items-center gap-2',
            look === 'stack' ? 'bottom-0 left-1/2 -translate-x-1/2 text-foreground' : 'right-5 bottom-[14px]',
            look === 'noir' ? 'text-white' : 'text-foreground')}
          style={{ '--p': '0' } as CSSProperties} aria-hidden>
          <span className="font-display text-[11px] font-bold tabular-nums tracking-wide">
            {pad(active + 1)}<span className="opacity-45"> / {pad(banners.length)}</span>
          </span>
          <span className={cn('relative h-[2px] w-9 overflow-hidden rounded-full', look === 'noir' ? 'bg-white/25' : 'bg-black/10')}>
            <span className="absolute inset-y-0 left-0 w-full origin-left rounded-full"
              style={{ transform: 'scaleX(var(--p))', background: look === 'noir' ? '#fff' : tone.a }} />
          </span>
        </div>
      )}
    </div>
  );
}

function Icon({ b, className, style }: { b: Banner; className?: string; style?: CSSProperties }) {
  return <svg viewBox={NOTO_VIEWBOX} className={className} style={style} aria-hidden dangerouslySetInnerHTML={{ __html: BANNER_ICON[b.icon] }} />;
}

/** 1안 누아르: 검정 바탕 + 은은한 색 빛, 흰 글씨 */
function Noir({ b }: { b: Banner }) {
  const t = TONE[b.tone];
  return (
    <div className="relative h-[150px] overflow-hidden rounded-[22px] bg-[#121214] p-5 text-white ring-1 ring-white/10 ring-inset">
      <div className="absolute -top-16 -right-10 size-56 rounded-full opacity-55 blur-3xl" style={{ background: t.a }} />
      <div className="absolute -bottom-24 left-10 size-40 rounded-full opacity-20 blur-3xl" style={{ background: t.b }} />
      <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent" />
      <Icon b={b} className="absolute top-5 right-5 size-[74px] drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)]" />
      <div className="relative flex h-full max-w-[72%] flex-col">
        <p className="flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.14em]" style={{ color: t.light }}>
          <span className="size-1 rounded-full" style={{ background: t.light }} />{b.eyebrow}
        </p>
        <p className="mt-2 font-display text-[21px] leading-[1.2] font-extrabold tracking-[-0.01em]">{b.title}</p>
        <p className="mt-1 truncate text-[12.5px] text-white/60">{b.desc}</p>
        <p className="mt-auto flex items-center gap-0.5 text-[12px] font-semibold text-white/90">{b.cta}<ChevronRight className="size-3.5" /></p>
      </div>
    </div>
  );
}

/** 2안 카드 스택: 뒤로 카드가 겹쳐 쌓인 깊은 그라데이션 카드 + 유리 알약 */
function Stack({ b }: { b: Banner }) {
  const t = TONE[b.tone];
  return (
    <div className="relative h-[150px] overflow-hidden rounded-[20px] p-5 pb-4 text-white"
      style={{ background: `linear-gradient(140deg, ${t.a} 0%, ${t.ink} 100%)`, boxShadow: `inset 0 1px 0 rgba(255,255,255,.3), inset 0 0 0 1px rgba(255,255,255,.12), 0 12px 20px -14px ${t.ink}` }}>
      <div className="absolute -top-24 -left-16 size-60 rounded-full bg-white/20 blur-3xl" />
      <Icon b={b} className="absolute top-4 right-4 size-[64px] drop-shadow-[0_10px_14px_rgba(0,0,0,0.3)]" />
      <div className="relative flex h-full flex-col">
        <p className="text-[11px] font-semibold tracking-[0.1em] text-white/75">{b.eyebrow}</p>
        <p className="mt-1.5 max-w-[74%] font-display text-[22px] leading-[1.15] font-extrabold tracking-[-0.01em]">{b.title}</p>
        <div className="mt-auto flex items-center gap-2 rounded-full bg-white/15 py-2 pr-2 pl-3.5 ring-1 ring-white/25 backdrop-blur-md ring-inset">
          <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-white/95">{b.desc}</span>
          <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-white px-2.5 py-1 text-[11.5px] font-bold" style={{ color: t.ink }}>{b.cta.replace(/ 보기$/, '')}<ChevronRight className="size-3" /></span>
        </div>
      </div>
    </div>
  );
}

/** 3안 에디토리얼: 흰 바탕 + 얇은 테두리, 색은 포인트로만 */
function Editorial({ b }: { b: Banner }) {
  const t = TONE[b.tone];
  return (
    <div className="relative h-[150px] overflow-hidden rounded-[20px] bg-white p-5 ring-1 ring-black/[0.07] ring-inset shadow-[0_1px_2px_rgba(0,0,0,0.04),0_10px_28px_-16px_rgba(0,0,0,0.18)]">
      <div className="absolute top-1/2 -right-8 size-[168px] -translate-y-1/2 rounded-full" style={{ background: t.soft }} />
      <div className="absolute top-1/2 right-[18px] size-[124px] -translate-y-1/2 rounded-full ring-1 ring-inset" style={{ '--tw-ring-color': `${t.a}22` } as CSSProperties} />
      <Icon b={b} className="absolute top-1/2 right-[34px] size-[78px] -translate-y-[54%] drop-shadow-[0_8px_14px_rgba(0,0,0,0.12)]" />
      <div className="absolute top-5 bottom-5 left-0 w-[3px] rounded-r-full" style={{ background: t.a }} />
      <div className="relative flex h-full max-w-[64%] flex-col">
        <p className="text-[10.5px] font-bold tracking-[0.14em]" style={{ color: t.ink }}>{b.eyebrow}</p>
        <p className="mt-2 font-display text-[21px] leading-[1.2] font-extrabold tracking-[-0.01em] text-foreground">{b.title}</p>
        <p className="mt-1 truncate text-[12.5px] text-muted-foreground">{b.desc}</p>
        <p className="mt-auto flex items-center gap-0.5 text-[12px] font-bold" style={{ color: t.ink }}>{b.cta}<ChevronRight className="size-3.5" /></p>
      </div>
    </div>
  );
}
