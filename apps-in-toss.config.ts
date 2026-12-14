import { defineConfig } from '@apps-in-toss/web-framework/config';

// 토스 미니앱 번들 설정. `npm run build:ait` → <appName>.ait 파일이 생기고 콘솔에 올린다.
// appName은 앱인토스 콘솔에 등록한 이름과 같아야 업로드된다. (콘솔에서 앱 만든 뒤 바꿀 것)
export default defineConfig({
  appName: 'geunal-ot',
  // 옷차림 사진: 카메라로 찍거나 앨범에서 고른다
  permissions: [
    { name: 'camera', access: 'access' },
    { name: 'photos', access: 'read' },
  ],
  navigationBar: {
    withBackButton: true,
    withHomeButton: true,
    theme: 'light',
  },
  webView: {
    // 위로 당겨 새로고침하면 쓰던 기록이 날아갈 수 있어 끈다
    pullToRefreshEnabled: false,
    overScrollMode: 'never',
  },
  webBundleDir: 'dist-ait',
});
