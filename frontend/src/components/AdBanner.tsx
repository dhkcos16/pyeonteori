import { useEffect, useRef, useState } from 'react';
import { config } from '../lib/config';
import { BANNER_RENDER_TIMEOUT_MS, attachBanner } from '../lib/toss';

/**
 * 배너 광고 지면. ENABLE_IN_APP_ADS=false 거나 배너 ID가 없으면 아무것도 그리지 않아요.
 * 광고가 실제로 그려지기 전에는 자리를 차지하지 않고, 광고가 없거나 실패하거나
 * 일정 시간 안에 안 뜨면(광고 제한·정지 포함) 지면을 통째로 치워요.
 * 그려진 뒤에는 리스트·버튼과 24px 이상 떨어지도록 위아래 여백을 줘요 (오클릭 방지 정책).
 */
export function AdBanner() {
  const ref = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState(false);
  const [rendered, setRendered] = useState(false);
  const enabled = config.ENABLE_IN_APP_ADS && !!config.BANNER_AD_GROUP_ID;

  useEffect(() => {
    if (!enabled || !ref.current) return;
    let alive = true;
    let shown = false;
    let destroy: (() => void) | null = null;
    const giveUp = () => {
      if (!alive) return;
      alive = false;
      clearTimeout(timer);
      destroy?.();
      setHidden(true);
    };
    const timer = setTimeout(() => {
      if (!shown) giveUp();
    }, BANNER_RENDER_TIMEOUT_MS);
    destroy = attachBanner(ref.current, giveUp, () => {
      if (!alive) return;
      shown = true;
      clearTimeout(timer);
      setRendered(true);
    });
    if (!destroy) giveUp();
    return () => {
      alive = false;
      clearTimeout(timer);
      destroy?.();
    };
  }, [enabled]);

  if (!enabled || hidden) return null;
  return <div ref={ref} className={rendered ? 'my-6 min-h-[64px]' : undefined} aria-label="광고" />;
}
