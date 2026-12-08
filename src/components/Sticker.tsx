import type { Comfort } from '../types';
import type { Sky } from '../lib/weather';

// 토스 버전: 그림 대신 색만 쓰는 표시
const SKY_LABEL: Record<Sky, string> = { sun: '맑음', partly: '구름 조금', cloud: '흐림', rain: '비', moon: '밤' };

// 하늘: 맑음 노랑, 구름 조금 연노랑, 흐림 회색, 비 파랑, 밤 남보라
export function SkyDot({ sky }: { sky: Sky }) {
  return (
    <span className="sky-dot" data-sky={sky}>
      <i aria-hidden="true" />
      <small>{SKY_LABEL[sky]}</small>
    </span>
  );
}

// 체감 5단계: 진한 파랑 → 연파랑 → 초록 → 연주황 → 주황
export function ComfortDot({ value, small }: { value: Comfort; small?: boolean }) {
  return <i className={`cdot${small ? ' sm' : ''}`} data-v={value} aria-hidden="true" />;
}
