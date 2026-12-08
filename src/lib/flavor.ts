// 같은 코드로 두 가지 앱을 만든다.
// - 기본: J 개인용 (옷차림 + 루틴·할 일·지출), Vercel 루트 주소
// - toss: 토스 미니앱용 (옷차림만, 라이트 고정, 다꾸 노트 스킨), /toss/ 주소
// `vite build --mode toss`(또는 toss-preview)로 빌드하면 TOSS가 true로 고정되고, 안 쓰는 화면은 번들에서 빠진다.
export const TOSS = import.meta.env.MODE === 'toss' || import.meta.env.MODE === 'toss-preview';

import type { Cover } from '../types';

// 토스 버전 다이어리 색: 투톤(진한 색 / 옅은 색) 4가지
export const COVERS: { value: Cover; label: string; main: string; sub: string }[] = [
  { value: 'violet', label: '바이올렛·베이비블루', main: '#8b7fc7', sub: '#cfe3f6' },
  { value: 'pink', label: '베이비핑크·로즈핑크', main: '#d77f97', sub: '#f8dfe5' },
  { value: 'apple', label: '그린애플·옐로우', main: '#79ad55', sub: '#f9eaa8' },
  { value: 'ivory', label: '아이보리·그레이', main: '#8d8a84', sub: '#efe9da' },
];

export function applyCover(cover: Cover = 'violet') {
  document.documentElement.dataset.cover = cover;
}
