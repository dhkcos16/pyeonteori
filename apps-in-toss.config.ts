import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  // 콘솔에 등록한 앱 이름과 같아야 해요.
  appName: 'pyeonteori',
  permissions: [
    { name: 'clipboard', access: 'write' },
    // 내 주변 편의점 찾기 (버튼을 눌렀을 때만 요청, 좌표는 저장하지 않음)
    { name: 'geolocation', access: 'access' },
  ],
  navigationBar: {
    withBackButton: true,
    withHomeButton: false,
    withTitle: true,
  },
  webBundleDir: 'dist',
});
