/// <reference types="vitest" />
import { fileURLToPath } from 'node:url';
import aitDevtools from '@apps-in-toss/devtools/unplugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// CSR 전용 SPA (앱인토스: SSR 불가). base './' 로 상대 경로 빌드 → ait build 가 dist/ 를 그대로 묶어요.
export default defineConfig({
  root: r('.'),
  base: './',
  envDir: r('..'),
  // devtools 플러그인은 개발 서버에서만 mock SDK와 패널을 켜고, 배포 번들에는 아무것도 넣지 않아요.
  plugins: [aitDevtools.vite(), react(), tailwindcss()],
  resolve: { alias: { '@shared': r('../shared') } },
  build: { outDir: r('../dist'), emptyOutDir: true, target: 'es2017' },
});
