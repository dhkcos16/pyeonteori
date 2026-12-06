const flag = (v: string | undefined) => v === 'true' || v === '1';

export const config = {
  /** 광고 지면 노출 여부. 콘솔 광고 활성화(자연 유입 500명) 후 true */
  ENABLE_IN_APP_ADS: flag(import.meta.env.VITE_ENABLE_IN_APP_ADS),
  /** 콘솔에서 발급받은 배너 광고 그룹 ID. 비우면 배너 지면이 그려지지 않아요 */
  BANNER_AD_GROUP_ID: import.meta.env.VITE_BANNER_AD_GROUP_ID || '',
  /** 근처 편의점 서버(server/ 배포 주소). 비우면 '내 주변' 탭이 숨겨져요 */
  NEARBY_API_URL: (import.meta.env.VITE_NEARBY_API_URL || '').replace(/\/$/, ''),
  /** 서버 없이 화면만 확인할 때 예시 매장을 보여줘요 (개발 서버는 자동으로 켜짐). 출시 빌드에서는 끄세요 */
  NEARBY_DEMO: flag(import.meta.env.VITE_NEARBY_DEMO) || (import.meta.env.DEV && !import.meta.env.VITE_NEARBY_API_URL),
  DATA_URL: import.meta.env.VITE_DATA_URL || './data/deals-latest.json',
  /** 광고가 켜졌을 때 꿀템 TOP을 몇 개까지 무료 공개할지 (광고가 꺼져 있으면 전부 공개) */
  HONEY_FREE_COUNT: 3,
};
