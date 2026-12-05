import { useEffect, useRef, useState } from 'react';
import { config } from '../lib/config';
import { attachBanner } from '../lib/toss';

/**
 * 배너 광고 지면. ENABLE_IN_APP_ADS=false 거나 배너 ID가 없으면 아무것도 그리지 않아요.
 * 리스트·버튼과 24px 이상 떨어지도록 위아래 여백을 강제해요 (오클릭 방지 정책).
 */
export function AdBanner() {
  const ref = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState(false);
  const enabled = config.ENABLE_IN_APP_ADS && !!config.BANNER_AD_GROUP_ID;

  useEffect(() => {
    if (!enabled || !ref.current) return;
    const destroy = attachBanner(ref.current, () => setHidden(true));
    if (!destroy) setHidden(true);
    return () => destroy?.();
  }, [enabled]);

  if (!enabled || hidden) return null;
  return <div ref={ref} className="my-6 min-h-[64px]" aria-label="광고" />;
}
