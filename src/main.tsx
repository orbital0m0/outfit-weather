import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { TOSS } from './lib/flavor';
import './diary.css';

// 토스 버전: 라이트 모드 고정(토스 규정) + 플래너 스킨
if (TOSS) {
  document.documentElement.dataset.flavor = 'toss';
  document.documentElement.dataset.theme = 'light';
  // 손글씨 글꼴은 앱에 같이 묶어서 배포한다(외부 글꼴 서버에 기대지 않음, OFL 라이선스)
  import('@fontsource/cormorant-garamond/latin-500.css');
  import('@fontsource/cormorant-garamond/latin-500-italic.css');
  import('@fontsource/cormorant-garamond/latin-600.css');
  import('@fontsource/gaegu/korean-400.css');
  import('@fontsource/gowun-dodum/korean-400.css');
  import('@fontsource/gowun-dodum/latin-400.css');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
