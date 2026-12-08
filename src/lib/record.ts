import type { DailyLog, Place, Segment, SegmentType, Setting, Settings, Transport, Workplace } from '../types';
import { OUTING_PRESET, type SegmentPreset } from './constants';
import { addMin, fromYMD, isHoliday, toMin } from './dates';

let counter = 0;
export const uid = (p = 's') => `${p}_${Date.now().toString(36)}${(counter++).toString(36)}`;

export function segmentFromPreset(p: SegmentPreset, places: Place[], settings?: Settings): Segment {
  const place = places.find((x) => x.key === p.placeKey) ?? places[0];
  // 출근길·밤(퇴근길)은 평소 경로를 기본값으로 채운다
  const route = (p.type === 'commute' || p.type === 'evening') && settings?.commuteTransports.length
    ? [...settings.commuteTransports]
    : undefined;
  return {
    transports: route,
    id: uid(),
    type: p.type,
    label: p.label,
    start: p.start,
    end: p.end,
    place,
    setting: p.setting,
    removedTags: [],
  };
}

// ── 일터 ─────────────────────────────────────
// 설정에 일터 목록이 없으면(예전 설정) 평일 시간·출퇴근 경로로 일터 하나를 만든다
export function workplacesOf(settings: Settings): Workplace[] {
  if (settings.workplaces) return settings.workplaces;
  const t = settings.weekdayTimes;
  const travel = toMin(t.commute.end) - toMin(t.commute.start);
  return [
    {
      id: 'w1',
      name: '사무실',
      placeKey: 'work',
      days: [1, 2, 3, 4, 5],
      start: t.commute.end,
      end: t.evening.start,
      route: [...settings.commuteTransports],
      travelMin: travel > 0 ? travel : 40,
    },
  ];
}

// 그날 일하는 곳 (시간순). 공휴일엔 "공휴일에도 일해요"인 곳만.
export function workplacesOn(ymd: string, settings: Settings): Workplace[] {
  const dow = fromYMD(ymd).getDay();
  const hol = isHoliday(ymd);
  return workplacesOf(settings)
    .filter((w) => w.days.includes(dow) && (!hol || w.holidays))
    .sort((a, b) => a.start.localeCompare(b.start));
}

export const isWorkDay = (ymd: string, settings: Settings) => workplacesOn(ymd, settings).length > 0;

// 옛 기록의 "낮"은 사무실로 부른다
export const roomName = (seg: Segment) => (seg.type === 'day' ? (seg.label === '낮' ? '사무실' : seg.label) : '실내');

// 그날 일터로 구간을 짠다: 출근길 → 일터 (→ 점심) → 이동 → 다음 일터 … → 퇴근길
export function workSegments(jobs: Workplace[], places: Place[], settings: Settings): Segment[] {
  if (!jobs.length) return [];
  const home = places.find((p) => p.kind === 'home') ?? places[0];
  const placeOf = (key: string) => places.find((p) => p.key === key) ?? home;
  const lunch = settings.weekdayTimes.lunch;
  const mk = (type: SegmentType, label: string, start: string, end: string, place: Place, setting: Setting, route?: Transport[]): Segment => ({
    id: uid(),
    type,
    label,
    start,
    end,
    place,
    setting,
    removedTags: [],
    transports: route?.length ? [...route] : undefined,
  });

  const segs: Segment[] = [];
  let lunchDone = false;
  jobs.forEach((w, i) => {
    if (i === 0) {
      // 재택이면 출근길이 없다
      if (w.placeKey !== 'home') segs.push(mk('commute', '출근길', addMin(w.start, -w.travelMin), w.start, home, 'outdoor', w.route));
    } else {
      const prev = jobs[i - 1];
      const from = toMin(prev.end) > toMin(w.start) - w.travelMin ? prev.end : addMin(w.start, -w.travelMin);
      // 재택 뒤에 나가는 길은 출근길, 일터 사이는 이동
      const label = prev.placeKey === 'home' ? '출근길' : '이동';
      if (w.placeKey !== 'home' && from < w.start) segs.push(mk('commute', label, from, w.start, placeOf(prev.placeKey), 'outdoor', w.route));
    }
    segs.push(mk('day', w.name || '일터', w.start, w.end, placeOf(w.placeKey), 'indoor'));
    // 점심 시간을 통째로 끼고 일하는 곳이면 점심 구간 (하루 한 번)
    if (!lunchDone && lunch && w.start <= lunch.start && w.end >= lunch.end && w.placeKey !== 'home') {
      segs.push(mk('lunch', '점심', lunch.start, lunch.end, placeOf(w.placeKey), 'outdoor'));
      lunchDone = true;
    }
  });
  const last = jobs[jobs.length - 1];
  const backEnd = addMin(last.end, last.travelMin);
  if (last.placeKey !== 'home' && last.end < backEnd) segs.push(mk('evening', '퇴근길', last.end, backEnd, home, 'outdoor', last.route));
  return segs;
}

// 온보딩 전에 예시 동네로 저장한 기록은, 다시 열면 등록한 집·회사로 바꾸고 날씨를 새로 받는다
export function migrateSamplePlaces(log: DailyLog, places: Place[]): DailyLog {
  let changed = false;
  const hourly = { ...log.hourly };
  const segments = log.segments.map((s) => {
    if (!s.place.regionName.includes('(예시)')) return s;
    const real = places.find((p) => p.kind === s.place.kind) ?? places[0];
    if (!real) return s;
    changed = true;
    delete hourly[s.place.key];
    return { ...s, place: real };
  });
  return changed ? { ...log, segments, hourly } : log;
}

export const askTransport = (s: Segment) =>
  s.type === 'commute' || s.type === 'evening' || s.type === 'outing' || s.type === 'custom';

// 날짜 유형에 맞는 새 기록 초안. 일터가 없는 날(쉬는 날)은 자동으로 "집" 상태.
export function newDraft(date: string, places: Place[], settings: Settings): DailyLog {
  const jobs = workplacesOn(date, settings);
  const rest = jobs.length === 0;
  return {
    date,
    status: rest ? 'home' : 'empty',
    dayType: rest ? 'restday' : 'weekday',
    preset: rest ? 'outing' : 'weekday',
    outfitTags: [],
    hourly: {},
    weatherSource: 'sample',
    segments: workSegments(jobs, places, settings),
    savedAt: '',
  };
}

// 쉬는 날인데 일하러 갔을 때: 고른 일터로 구간을 짠다
export function withWorkday(log: DailyLog, places: Place[], settings: Settings, jobs: Workplace[]): DailyLog {
  const sorted = [...jobs].sort((a, b) => a.start.localeCompare(b.start));
  return { ...log, status: 'empty', preset: 'weekday', segments: workSegments(sorted, places, settings) };
}

export function withOuting(log: DailyLog, places: Place[]): DailyLog {
  return { ...log, status: 'empty', preset: 'outing', segments: [segmentFromPreset(OUTING_PRESET, places)] };
}

export function addOutingSegment(log: DailyLog, places: Place[]): DailyLog {
  const seg = segmentFromPreset({ ...OUTING_PRESET, label: '추가 외출', start: '20:00', end: '21:30' }, places);
  return { ...log, segments: [...log.segments, { ...seg, type: 'custom' }] };
}

export interface ValidationResult {
  ok: boolean;
  outfit?: string;
  segments: Record<string, string>;
}

export const hasOutfit = (log: DailyLog) => !!log.photo || !!log.outfitMemo?.trim() || log.outfitTags.length > 0;
export const doneSegments = (log: DailyLog) => log.segments.filter((s) => s.comfort != null);
export const leftSegments = (log: DailyLog) => log.segments.filter((s) => s.comfort == null);

// 채운 만큼 저장한다. 아무것도 입력하지 않았거나 시간이 거꾸로일 때만 막는다.
export function validate(log: DailyLog): ValidationResult {
  const r: ValidationResult = { ok: true, segments: {} };
  if (log.status === 'home') return r;
  for (const s of log.segments) {
    if (s.start >= s.end) {
      r.ok = false;
      r.segments[s.id] = '끝나는 시간이 시작보다 늦어야 해요.';
    }
  }
  if (!hasOutfit(log) && doneSegments(log).length === 0) {
    r.ok = false;
    r.outfit = '오늘 입은 옷이나 구간 체감 중 하나만 남겨도 저장돼요.';
  }
  return r;
}
