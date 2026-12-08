// 환경별 개인 체감.
// 같은 사람도 밖, 꽉 찬 지하철, 사무실에서 느끼는 게 다르므로 하나의 숫자로 뭉치지 않는다.
//  - 밖: 날씨 체감온도 + 내 보정값 = "나에게 체감"
//  - 지하철·버스 안: 바깥 온도와 상관이 적어서 숫자 대신 경향(혼잡할 때 더웠던 비율)
//  - 사무실: 냉난방별 경향
import type { ColdSensitivity, Comfort, DailyLog, HourlyWeather, Segment } from '../types';
import { OUTER_WARMTH, isVehicle } from './constants';
import { segmentWeather } from './weather';

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const rode = (s: Segment) => (s.transports ?? []).some(isVehicle);

// ── 입은 옷의 두께 ─────────────────────────────
// 아우터 0(없음)~4(패딩) + 니트류·목도리 조금. 아무 단서가 없으면 null (계산에서 뺀다)
export function warmthOf(tags: string[], memo: string | undefined, removed: string[] = []): number | null {
  const text = [...tags.filter((t) => !removed.includes(t)), memo ?? ''].join(' ');
  if (!text.trim()) return null;
  let outer = 0;
  for (const [word, w] of Object.entries(OUTER_WARMTH)) {
    if (text.includes(word) && !removed.includes(word)) outer = Math.max(outer, w);
  }
  if (removed.includes('외투')) outer = 0;
  let extra = 0;
  if (/니트|맨투맨|후드|기모/.test(text)) extra += 0.5;
  if (/목도리|머플러/.test(text)) extra += 0.5;
  if (/장갑/.test(text)) extra += 0.3;
  return outer + extra;
}

// 이 두께의 옷이 보통 딱 좋은 체감온도
const idealFeels = (warmth: number) => 23 - 5.25 * warmth; // 가디건 18° · 자켓 12° · 코트 7° · 패딩 2° 무렵

// 보통 사람이라면 느꼈을 체감 (-2 많이 추움 ~ 2 많이 더움)
export const expectedComfort = (feels: number, warmth: number) => clamp((feels - idealFeels(warmth)) / 4, -2, 2);

// ── 밖: 개인 보정값 ─────────────────────────────
const PRIOR: Record<ColdSensitivity, number> = { cold: -2, normal: 0, hot: 2 };
const PRIOR_WEIGHT = 4; // 기록 4개만큼 처음 답을 믿는다

export interface OutdoorFeel {
  offset: number; // 양수면 남보다 덥게, 음수면 춥게 느낌 (°)
  count: number; // 계산에 쓴 기록 수
  level: 'none' | 'rough' | 'fair' | 'good';
}

// 밖에서 느낀 체감만 모은다. 차를 탄 구간은 밖 체감(comfort)만 쓰고,
// 예전 기록에서 "차 안에서" 덥거나 추웠다고 한 건 밖 체감이 아니므로 뺀다.
export function outdoorObservations(logs: DailyLog[]) {
  const out: { feels: number; comfort: Comfort; warmth: number; date: string }[] = [];
  for (const log of logs) {
    if (log.status !== 'logged') continue;
    for (const s of log.segments) {
      if (s.comfort == null || s.setting === 'indoor') continue;
      if (rode(s) && s.insideComfort == null && (s.discomfortAt === 'inside' || s.discomfortAt === 'both')) continue;
      const wx = segmentWeather(log.hourly[s.place.key] as HourlyWeather[] | undefined, s);
      const warmth = warmthOf(log.outfitTags, log.outfitMemo, s.removedTags);
      if (!wx || warmth == null) continue;
      out.push({ feels: wx.feelsLike, comfort: s.comfort, warmth, date: log.date });
    }
  }
  return out;
}

export function outdoorFeel(logs: DailyLog[], sensitivity: ColdSensitivity = 'normal'): OutdoorFeel {
  const obs = outdoorObservations(logs);
  // 한 기록이 1단계 차이 나면 약 4° 차이로 본다
  const sum = obs.reduce((acc, o) => acc + clamp((o.comfort - expectedComfort(o.feels, o.warmth)) * 4, -8, 8), 0);
  const offset = (PRIOR[sensitivity] * PRIOR_WEIGHT + sum) / (PRIOR_WEIGHT + obs.length);
  const n = obs.length;
  return {
    offset: Math.round(offset * 2) / 2,
    count: n,
    level: n === 0 ? 'none' : n < 5 ? 'rough' : n < 15 ? 'fair' : 'good',
  };
}

export const myFeels = (feels: number, f: OutdoorFeel) => Math.round(feels + f.offset);

// ── 지하철·버스 안 ─────────────────────────────
export interface Tally {
  total: number;
  hot: number;
  cold: number;
}
const tally = (list: Comfort[]): Tally => ({
  total: list.length,
  hot: list.filter((c) => c > 0).length,
  cold: list.filter((c) => c < 0).length,
});

export interface InsideFeel {
  all: Tally;
  crowded: Tally; // 꽉 찬 날
  heated: Tally; // 난방 켜진 날
}

export function insideFeel(logs: DailyLog[]): InsideFeel {
  const all: Comfort[] = [];
  const crowded: Comfort[] = [];
  const heated: Comfort[] = [];
  for (const log of logs) {
    if (log.status !== 'logged') continue;
    for (const s of log.segments) {
      if (!rode(s)) continue;
      // 새 기록은 안 체감을 따로 받고, 예전 기록은 "차 안에서"라고 답한 경우만 쓴다
      const c = s.insideComfort ?? (s.discomfortAt === 'inside' ? s.comfort : undefined);
      if (c == null) continue;
      all.push(c);
      if (s.crowd === 'high') crowded.push(c);
      if (s.vehicleClimate === 'heating') heated.push(c);
    }
  }
  return { all: tally(all), crowded: tally(crowded), heated: tally(heated) };
}

// ── 사무실 ─────────────────────────────
export interface RoomFeel {
  heating: Tally;
  cooling: Tally;
  all: Tally;
}

export function roomFeel(logs: DailyLog[]): RoomFeel {
  const heating: Comfort[] = [];
  const cooling: Comfort[] = [];
  const all: Comfort[] = [];
  for (const log of logs) {
    if (log.status !== 'logged') continue;
    for (const s of log.segments) {
      if (s.setting === 'outdoor' || s.comfort == null) continue;
      all.push(s.comfort);
      if (s.roomClimate === 'heating') heating.push(s.comfort);
      if (s.roomClimate === 'cooling') cooling.push(s.comfort);
    }
  }
  return { heating: tally(heating), cooling: tally(cooling), all: tally(all) };
}

// ── 문장 ─────────────────────────────
export function outdoorSentence(f: OutdoorFeel): string {
  if (Math.abs(f.offset) < 1) return '밖에서는 날씨 체감과 비슷하게 느껴요.';
  const d = Math.abs(f.offset);
  return f.offset < 0 ? `밖에서는 날씨 체감보다 ${d}° 더 춥게 느끼는 편이에요.` : `밖에서는 날씨 체감보다 ${d}° 더 따뜻하게 느끼는 편이에요.`;
}

const leans = (t: Tally) => (t.total >= 2 && t.hot / t.total >= 0.6 ? 'hot' : t.total >= 2 && t.cold / t.total >= 0.6 ? 'cold' : null);

export function insideSentence(f: InsideFeel): string | null {
  if (f.all.total === 0) return null;
  if (leans(f.crowded) === 'hot') return `사람이 꽉 찬 날엔 ${f.crowded.total}번 중 ${f.crowded.hot}번 더웠어요.`;
  if (leans(f.heated) === 'hot') return `난방이 켜진 날엔 ${f.heated.total}번 중 ${f.heated.hot}번 더웠어요.`;
  if (leans(f.all) === 'hot') return `${f.all.total}번 중 ${f.all.hot}번 더웠어요.`;
  if (leans(f.all) === 'cold') return `${f.all.total}번 중 ${f.all.cold}번 추웠어요.`;
  return `${f.all.total}번 기록했어요. 아직 뚜렷한 경향은 없어요.`;
}

export function roomSentence(f: RoomFeel): string | null {
  if (f.all.total === 0) return null;
  if (leans(f.heating) === 'hot') return `난방 켜진 날엔 ${f.heating.total}번 중 ${f.heating.hot}번 더웠어요.`;
  if (leans(f.cooling) === 'cold') return `에어컨 켜진 날엔 ${f.cooling.total}번 중 ${f.cooling.cold}번 추웠어요.`;
  if (leans(f.all) === 'hot') return `${f.all.total}번 중 ${f.all.hot}번 더웠어요.`;
  if (leans(f.all) === 'cold') return `${f.all.total}번 중 ${f.all.cold}번 추웠어요.`;
  return `${f.all.total}번 기록했어요. 대체로 괜찮았어요.`;
}

// 오늘 입을 옷에 붙일 한 줄: 지하철에서 더운 편이면 벗기 쉬운 겉옷
// 받침 있으면 '이', 없으면 '가'
export const iga = (w: string) => {
  const c = w.charCodeAt(w.length - 1);
  return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? `${w}이` : `${w}가`;
};

export function layeringTip(inside: InsideFeel, room: RoomFeel, place = '사무실'): string | null {
  const tips: string[] = [];
  if (leans(inside.crowded) === 'hot' || leans(inside.all) === 'hot' || leans(inside.heated) === 'hot') {
    tips.push('지하철에서 더운 편이라, 안에는 얇게 입고 앞을 열 수 있는 겉옷이 좋아요');
  } else if (leans(inside.all) === 'cold') {
    tips.push('차 안에서 추운 편이라 얇은 겉옷 하나를 더 챙기세요');
  }
  if (leans(room.cooling) === 'cold' || leans(room.all) === 'cold') tips.push(`${iga(place)} 추운 편이라 걸칠 옷을 챙기세요`);
  else if (leans(room.heating) === 'hot' || leans(room.all) === 'hot') tips.push(`${iga(place)} 더운 편이라 안에 입는 옷은 가볍게요`);
  return tips.length ? `${tips.join('. ')}.` : null;
}
