import type { Comfort } from '../types';
import type { Sky } from '../lib/weather';

// 다꾸 노트용 스티커: 손으로 그린 듯한 선(둥근 끝) + 파스텔 면.
// 흰 테두리(스티커 가장자리)와 그림자는 CSS의 .sticker에서 입힌다.
const INK = '#5a4a3f';
const line = { stroke: INK, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

const SKY_LABEL: Record<Sky, string> = { sun: '맑음', partly: '구름 조금', cloud: '흐림', rain: '비', moon: '밤' };

function Eyes({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  return (
    <>
      <circle cx={x1} cy={y} r={1.3} fill={INK} />
      <circle cx={x2} cy={y} r={1.3} fill={INK} />
    </>
  );
}

const CLOUD = 'M13 36h21a7.5 7.5 0 0 0 .5-15 10.5 10.5 0 0 0-20-2.5A8.8 8.8 0 0 0 13 36z';

export function WeatherSticker({ sky, size = 40 }: { sky: Sky; size?: number }) {
  return (
    <svg className="sticker" width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={SKY_LABEL[sky]} fill="none">
      {sky === 'sun' && (
        <>
          <g {...line}>
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i * Math.PI) / 4;
              return <path key={i} d={`M${24 + Math.cos(a) * 14} ${24 + Math.sin(a) * 14}L${24 + Math.cos(a) * 19} ${24 + Math.sin(a) * 19}`} />;
            })}
          </g>
          <circle cx="24" cy="24" r="10" fill="#ffd66b" {...line} />
          <Eyes x1={20.5} x2={27.5} y={22.5} />
          <path d="M21 26.5q3 2.6 6 0" {...line} strokeWidth={1.6} />
        </>
      )}
      {sky === 'partly' && (
        <>
          <g {...line}>
            {[-2.4, -1.6, -0.8, 0, 0.8].map((a) => (
              <path key={a} d={`M${31 + Math.cos(a) * 11} ${17 + Math.sin(a) * 11}L${31 + Math.cos(a) * 15} ${17 + Math.sin(a) * 15}`} />
            ))}
          </g>
          <circle cx="31" cy="17" r="8" fill="#ffd66b" {...line} />
          <path d={CLOUD} transform="translate(-3 4)" fill="#ffffff" {...line} />
          <Eyes x1={17} x2={24} y={32} />
          <path d="M18.5 35q2 1.6 4 0" {...line} strokeWidth={1.5} />
        </>
      )}
      {sky === 'cloud' && (
        <>
          <path d={CLOUD} transform="translate(0 1)" fill="#f2f5f8" {...line} />
          <Eyes x1={20} x2={27} y={29} />
          <path d="M21.5 32.5h4" {...line} strokeWidth={1.5} />
        </>
      )}
      {sky === 'rain' && (
        <>
          <path d={CLOUD} transform="translate(0 -6)" fill="#e9f1f8" {...line} />
          <Eyes x1={20} x2={27} y={22} />
          <path d="M21.5 26q2-1.4 4 0" {...line} strokeWidth={1.5} />
          {[15, 24, 33].map((x, i) => (
            <path
              key={x}
              d={`M${x} ${36 + (i % 2) * 2}q-2.4 3.2 0 4.6q2.4-1.4 0-4.6z`}
              fill="#8cc0ec"
              stroke={INK}
              strokeWidth={1.4}
              strokeLinejoin="round"
            />
          ))}
        </>
      )}
      {sky === 'moon' && (
        <>
          <path d="M27 8a16 16 0 1 0 13 25A12.5 12.5 0 0 1 27 8z" fill="#ffe48a" {...line} />
          <circle cx="20" cy="25" r="1.3" fill={INK} />
          <path d="M19 30q2.2 1.6 4.4 0" {...line} strokeWidth={1.5} />
          <path d="M37 11l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" fill="#ffe48a" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

const FACE_FILL: Record<Comfort, string> = { [-2]: '#c7e2fa', [-1]: '#dcecfb', 0: '#d3f0dc', 1: '#ffe6cf', 2: '#ffd2b5' };

// 체감 5단계 얼굴: 덜덜 → 으슬 → 방긋 → 송글 → 헥헥
export function FaceSticker({ value, size = 34 }: { value: Comfort; size?: number }) {
  return (
    <svg className="sticker face" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" fill="none">
      {value <= -1 && (
        <g {...line} strokeWidth={1.6}>
          <path d="M3.5 15.5l2.5 1.5M3 22l3-1" />
          <path d="M36.5 15.5L34 17M37 22l-3-1" />
          {value === -2 && <path d="M4 28.5l2.6-.6M36 28.5l-2.6-.6" />}
        </g>
      )}
      <circle cx="20" cy="21" r="14" fill={FACE_FILL[value]} {...line} />
      {value === -2 && (
        <>
          <Eyes x1={15} x2={25} y={18.5} />
          <path d="M13.5 27l2-1.6 2 1.6 2-1.6 2 1.6 2-1.6 2 1.6" {...line} strokeWidth={1.5} />
        </>
      )}
      {value === -1 && (
        <>
          <Eyes x1={15} x2={25} y={19} />
          <path d="M16 27.5q4-2.6 8 0" {...line} strokeWidth={1.6} />
        </>
      )}
      {value === 0 && (
        <>
          <path d="M12.6 19.5q2.2-2.8 4.4 0M23 19.5q2.2-2.8 4.4 0" {...line} strokeWidth={1.6} />
          <circle cx="11.5" cy="24" r="2.2" fill="#f7b6c2" />
          <circle cx="28.5" cy="24" r="2.2" fill="#f7b6c2" />
          <path d="M15 24.5q5 5.2 10 0" {...line} strokeWidth={1.7} />
        </>
      )}
      {value === 1 && (
        <>
          <Eyes x1={15} x2={25} y={19} />
          <path d="M16 25q4 3.2 8 0" {...line} strokeWidth={1.6} />
          <path d="M31.5 9q-2.6 3.4 0 5q2.6-1.6 0-5z" fill="#9fd0f5" stroke={INK} strokeWidth={1.3} strokeLinejoin="round" />
        </>
      )}
      {value === 2 && (
        <>
          <path d="M12.5 16.5l3.6 2.2-3.6 2.2M27.5 16.5l-3.6 2.2 3.6 2.2" {...line} strokeWidth={1.6} />
          <ellipse cx="20" cy="27" rx="3.4" ry="3" fill="#d9705f" {...line} strokeWidth={1.5} />
          <circle cx="11.5" cy="24" r="2.2" fill="#f59a8c" opacity="0.8" />
          <circle cx="28.5" cy="24" r="2.2" fill="#f59a8c" opacity="0.8" />
          <path d="M32.5 7q-2.6 3.4 0 5q2.6-1.6 0-5zM6.5 9.5q-2.2 2.8 0 4.2q2.2-1.4 0-4.2z" fill="#9fd0f5" stroke={INK} strokeWidth={1.3} strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}
