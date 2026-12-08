// 기능 명세서(MVP)의 데이터 모델을 그대로 옮긴 타입.
// 명세와 다른 점: 사진은 URL 대신 Blob으로 기기에 저장한다(photo).

export type PlaceKey = string; // 'home' | 'work' | 저장 장소 키 (예: 'p_8f2a')
export type DayStatus = 'logged' | 'home' | 'empty';
export type Comfort = -2 | -1 | 0 | 1 | 2; // 많이 추움 ~ 많이 더움
export type Category = 'top' | 'bottom' | 'outer' | 'accessory';
export type SegmentType = 'commute' | 'lunch' | 'day' | 'evening' | 'outing' | 'custom';
export type Transport = 'walk' | 'subway' | 'bus' | 'car';
export type Setting = 'outdoor' | 'indoor' | 'mixed';
export type DiscomfortAt = 'outside' | 'inside' | 'both'; // 어디서 덥거나 추웠는지
export type Climate = 'heating' | 'cooling' | 'off'; // 지하철·버스·사무실 냉난방
export type Crowd = 'low' | 'mid' | 'high'; // 지하철·버스 혼잡도
export type ColdSensitivity = 'cold' | 'normal' | 'hot'; // 추위·더위 타는 정도 (스스로 답한 값)

export interface Place {
  key: PlaceKey;
  kind: 'home' | 'work' | 'saved';
  label: string; // '집', '회사', '성수동'
  regionName: string; // 동 단위까지만
  lat: number; // 동 중심 위경도 (Open-Meteo 조회용)
  lon: number;
  lastUsedAt?: string; // 최근 장소 칩 정렬용
}

export interface HourlyWeather {
  hour: number; // 0~23
  temp: number;
  feelsLike: number; // Open-Meteo apparent_temperature
  wind: number; // m/s
  humidity: number;
  precip: number; // mm
  cloud?: number; // 구름 양 % (스티커용, 예전 기록엔 없음)
}

export interface DayWeather {
  hours: HourlyWeather[];
  source: 'open-meteo' | 'sample';
}

export interface WeatherCorrection {
  temp?: number;
  feelsLike?: number;
  screenshot?: Blob; // 참고용 캡처, OCR 없음
}

export interface Segment {
  id: string;
  type: SegmentType;
  label: string; // '출근길'
  start: string; // '08:10'
  end: string; // '08:50'
  place: Place; // 기록 당시 장소 스냅샷
  setting: Setting;
  removedTags: string[]; // 이 구간에 벗고 있던 옷
  comfort?: Comfort; // 차를 탄 구간이면 밖(걷고 기다릴 때) 체감, 아니면 그 구간 체감
  insideComfort?: Comfort; // 지하철·버스·차 안 체감 (차를 탄 구간)
  crowd?: Crowd; // 지하철·버스 혼잡도
  transports?: Transport[]; // 여러 개 선택 가능 (도보 + 지하철 등)
  discomfortAt?: DiscomfortAt; // (이전 기록) 어디서 덥거나 추웠는지. 지금은 밖/차 안 체감을 따로 받는다
  vehicleClimate?: Climate; // 지하철·버스·차 안 냉난방 (차를 탄 구간)
  roomClimate?: Climate; // 사무실 등 실내 냉난방 (실내 구간)
  correction?: WeatherCorrection; // 있으면 매칭에 우선 사용
}

export interface DailyLog {
  date: string; // '2026-11-03' (기본 키)
  status: DayStatus;
  dayType: 'weekday' | 'restday';
  preset: 'weekday' | 'outing' | 'remote';
  photo?: Blob; // 하루 1장 전신 사진 (선택)
  outfitMemo?: string; // 사진 대신 옷차림 메모 (선택)
  outfitTags: string[]; // 사진·메모·태그 중 하나 이상 필수
  sourceLogId?: string; // 아침에 참고한 카드(과거 기록)
  hourly: Record<PlaceKey, HourlyWeather[]>; // 그날 쓴 장소만큼
  weatherSource: 'open-meteo' | 'sample';
  segments: Segment[];
  memo?: string; // 그날 전체 메모
  savedAt: string;
}

export type WeekdaySegment = 'commute' | 'lunch' | 'day' | 'evening';

export type Cover = 'blue' | 'pink' | 'apple' | 'ivory';

// 일터: 요일·시간·가는 길을 정해두면 그날 구간(출근길·일터·점심·이동·퇴근길)을 자동으로 짠다
export interface Workplace {
  id: string;
  name: string; // 회사, 카페, 학원…
  placeKey: string; // 날씨를 가져올 장소 ('home'이면 집에서 일함)
  days: number[]; // 0=일 … 6=토
  start: string; // 일 시작 'HH:MM'
  end: string; // 일 끝
  route: Transport[]; // 가는 길 이동수단
  travelMin: number; // 가는 데 걸리는 시간(분)
  holidays?: boolean; // 공휴일에도 일함
}

export interface Settings {
  onboarded: boolean; // 온보딩(집·회사 등록)을 마쳤는지
  recordMode: 'photo' | 'memo'; // 기본 기록 방식
  commuteTransports: Transport[]; // 평소 출퇴근 경로 → 출근길·퇴근길 기본값
  weekdayTimes: Record<WeekdaySegment, { start: string; end: string }>; // 평일 구간 기본 시간
  routines: RoutineItem[]; // 하루 루틴 목록
  coldSensitivity?: ColdSensitivity; // 개인 체감 계산의 시작값
  cover?: Cover; // 토스 버전 다이어리 색
  workplaces?: Workplace[]; // 없으면 예전 설정(평일 시간·출퇴근 경로)에서 하나 만들어 쓴다
}

export interface OutfitDraftItem {
  id: string;
  label: string; // '베이지 트렌치'
  category?: Category; // 메모에서 나온 항목은 없을 수 있음
  state: 'worn' | 'skipped' | 'replaced' | 'added';
  replacedBy?: string; // state가 replaced일 때 '가디건'
}

// 아침 체크리스트. 오늘 하루만 유지한다.
export interface OutfitDraft {
  date: string;
  sourceLogId: string; // 선택한 카드(과거 기록)의 날짜
  items: OutfitDraftItem[];
}

// ── 하루 루틴 ──────────────────────────────
export interface RoutineItem {
  id: string;
  title: string; // '아침 햇빛 10분 + 따뜻한 물'
  hint?: string; // '연재 한 편 또는 앱 업데이트 하나'
  counter?: string; // 횟수를 세는 항목 이름 ('따뜻한 물')
  unit?: string; // 횟수 단위 ('잔'), 없으면 '번'
  fields?: string[]; // 적는 칸 ('오늘 해낸 것', '고마운 사람', '내일의 나에게')
  note?: string; // 한 줄 메모 칸 안내 ('무엇을 발행했나요')
}

export interface RoutineEntry {
  done: boolean;
  count?: number;
  fields?: string[];
  note?: string;
}

export interface RoutineDay {
  date: string;
  items: Record<string, RoutineEntry>; // RoutineItem.id → 기록
}

// ── 주간 할 일 ──────────────────────────────
export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
  carriedFrom?: string; // 지난주에서 넘어온 경우 그 주의 시작일
  moved?: boolean; // 다음 주로 넘긴 항목
}

export interface TodoWeek {
  weekStart: string; // 그 주 월요일 '2026-12-07'
  items: TodoItem[];
}

// ── 지출 ──────────────────────────────
export type ExpenseCategory = 'food' | 'cafe' | 'transport' | 'living' | 'shopping' | 'leisure' | 'etc';

export interface Expense {
  id: string;
  date: string;
  amount: number; // 원
  category: ExpenseCategory;
  memo?: string;
  createdAt: string;
}
