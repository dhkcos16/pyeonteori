import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  // 콘솔에 등록한 앱 이름과 같아야 해요.
  appName: 'pyeonteori',
  permissions: [{ name: 'clipboard', access: 'write' }],
  navigationBar: {
    withBackButton: true,
    withHomeButton: false,
    withTitle: true,
  },
  webBundleDir: 'dist',
});
