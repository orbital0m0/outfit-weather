// 루틴·할 일·지출에 쓰는 기본값과 계산
import type { ExpenseCategory, RoutineDay, RoutineEntry, RoutineItem } from '../types';
import { addDays, fromYMD, toYMD } from './dates';

export const DEFAULT_ROUTINES: RoutineItem[] = [
  { id: 'r-sun', title: '아침 햇빛 10분 + 따뜻한 물', counter: '따뜻한 물', unit: '잔' },
  { id: 'r-diary', title: '저녁 일기 3줄', fields: ['오늘 해낸 것', '고마운 사람', '내일의 나에게'] },
  { id: 'r-night', title: '밤 9시 이후 큰 결정 안 하기' },
  { id: 'r-publish', title: '발행 1회', hint: '연재 한 편 또는 앱 업데이트 하나', note: '무엇을 발행했나요' },
  { id: 'r-write', title: '배운 만큼 쓰기', note: '무엇을 배웠나요' },
  { id: 'r-warm', title: '따뜻한 사람 한 명과 연락·만남', note: '누구와' },
  { id: 'r-soil', title: '젖은 흙 말리기', hint: '공간·파일·구독 하나 정리', note: '무엇을 정리했나요' },
  { id: 'r-erase', title: '안 해도 되는 일 하나 지우기', note: '무엇을 지웠나요' },
];

export const emptyEntry = (): RoutineEntry => ({ done: false });

export function doneCount(day: RoutineDay | undefined, routines: RoutineItem[]): number {
  if (!day) return 0;
  return routines.filter((r) => day.items[r.id]?.done).length;
}

// ── 주 ──────────────────────────────
// 그 날짜가 속한 주의 월요일
export function weekStartOf(ymd: string): string {
  const d = fromYMD(ymd);
  const dow = (d.getDay() + 6) % 7; // 월=0 … 일=6
  d.setDate(d.getDate() - dow);
  return toYMD(d);
}

export function weekLabel(weekStart: string): string {
  const s = fromYMD(weekStart);
  const e = fromYMD(addDays(weekStart, 6));
  const md = (d: Date) => `${d.getMonth() + 1}월 ${d.getDate()}일`;
  return `${md(s)} – ${e.getMonth() === s.getMonth() ? `${e.getDate()}일` : md(e)}`;
}

// ── 지출 ──────────────────────────────
export const EXPENSE_CATEGORIES: { value: ExpenseCategory; label: string }[] = [
  { value: 'food', label: '식비' },
  { value: 'cafe', label: '카페·간식' },
  { value: 'transport', label: '교통' },
  { value: 'living', label: '생활' },
  { value: 'shopping', label: '쇼핑' },
  { value: 'leisure', label: '문화·여가' },
  { value: 'etc', label: '기타' },
];

export const categoryLabel = (c: ExpenseCategory) => EXPENSE_CATEGORIES.find((x) => x.value === c)?.label ?? '기타';

export const won = (n: number) => `${Math.round(n).toLocaleString('ko-KR')}원`;

export const monthStartOf = (ymd: string) => `${ymd.slice(0, 7)}-01`;
