import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build`              → 개인용 PWA(dist/) + 토스 버전(dist/toss/)을 한 번에 (Vercel)
// `npm run build:preview`      → 개인용 미리보기 단일 HTML (서비스워커 없음)
// `npm run build:toss-preview` → 토스 버전 미리보기 단일 HTML
// `npm run build:ait`          → 앱인토스 번들(dist-ait/ → <appName>.ait)
// GitHub Pages는 /outfit-weather/ 아래에서 열리므로 BASE_PATH로 경로를 맞춘다 (Vercel은 기본값 '/')
const base = process.env.BASE_PATH ?? '/';

// 토스 버전: 라이트 고정, 외부 글꼴 링크 제거
function tossHtml(): Plugin {
  return {
    name: 'toss-html',
    transformIndexHtml(html) {
      return html
        .replace('content="light dark"', 'content="light"')
        .replace(/<meta name="theme-color"[^>]*dark\)" \/>\n\s*/, '')
        .replace(/<meta name="theme-color"[^>]*\/>/, '<meta name="theme-color" content="#fdfcfb" />')
        // Pretendard 링크는 빼고, 앱에 묶은 손글씨 글꼴(main.tsx)을 쓴다
        .replace(/<link\s+rel="preconnect" href="https:\/\/cdn\.jsdelivr\.net"[\s\S]*?\/>\s*<link\s+rel="stylesheet"[\s\S]*?\/>\s*/, '');
    },
  };
}

export default defineConfig(({ mode }) => {
  const toss = mode.startsWith('toss');
  const preview = mode.endsWith('preview');
  // 앱인토스 번들: 토스 앱이 파일을 직접 여니 상대 경로로, PWA 없이
  const ait = mode === 'toss-ait';
  return {
    base: preview || ait ? './' : toss ? `${base}toss/` : base,
    plugins: [
      react(),
      toss && tossHtml(),
      preview
        ? viteSingleFile()
        : !toss &&
          VitePWA({
            registerType: 'autoUpdate',
            workbox: {
              // /toss/는 다른 앱이라 개인용 서비스워커가 가로채지 않게 한다
              navigateFallbackDenylist: [/^\/toss/],
            },
            manifest: {
              name: '그날의 옷',
              short_name: '그날의 옷',
              description: '그날 날씨와 옷차림, 체감을 기록하고 비슷한 날에 다시 꺼내 보는 앱',
              lang: 'ko',
              theme_color: '#f3f5f7',
              background_color: '#f3f5f6',
              display: 'standalone',
              start_url: '.',
              scope: '.',
              icons: [{ src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
            },
          }),
    ],
    build: ait
      ? { outDir: 'dist-ait', emptyOutDir: true }
      : preview
      ? { outDir: toss ? 'dist-toss-preview' : 'dist-preview' }
      : toss
        ? { outDir: 'dist/toss', emptyOutDir: true }
        : undefined,
  };
});
