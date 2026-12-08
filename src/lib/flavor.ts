// 같은 코드로 두 가지 앱을 만든다.
// - 기본: J 개인용 (옷차림 + 루틴·할 일·지출), Vercel 루트 주소
// - toss: 토스 미니앱용 (옷차림만, 라이트 고정, 다꾸 노트 스킨), /toss/ 주소
// `vite build --mode toss`(또는 toss-preview)로 빌드하면 TOSS가 true로 고정되고, 안 쓰는 화면은 번들에서 빠진다.
export const TOSS = import.meta.env.MODE === 'toss' || import.meta.env.MODE === 'toss-preview';
