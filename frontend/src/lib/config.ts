const flag = (v: string | undefined) => v === 'true' || v === '1';

export const config = {
  /** 광고 지면 노출 여부. 콘솔 광고 활성화(자연 유입 500명) 후 true */
  ENABLE_IN_APP_ADS: flag(import.meta.env.VITE_ENABLE_IN_APP_ADS),
  /** 콘솔에서 발급받은 배너 광고 그룹 ID. 비우면 배너 지면이 그려지지 않아요 */
  BANNER_AD_GROUP_ID: import.meta.env.VITE_BANNER_AD_GROUP_ID || '',
  DATA_URL: import.meta.env.VITE_DATA_URL || './data/deals-latest.json',
  /** 광고가 켜졌을 때 꿀템 TOP을 몇 개까지 무료 공개할지 (광고가 꺼져 있으면 전부 공개) */
  HONEY_FREE_COUNT: 3,
};
