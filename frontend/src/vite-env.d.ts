/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_ENABLE_IN_APP_ADS?: string;
  readonly VITE_BANNER_AD_GROUP_ID?: string;
  readonly VITE_REWARDED_AD_GROUP_ID?: string;
  readonly VITE_DATA_URL?: string;
}
interface ImportMeta { readonly env: ImportMetaEnv }
