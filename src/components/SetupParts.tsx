import type { Place, Transport, Workplace } from '../types';
import { TRANSPORT } from '../lib/constants';
import { DongSearch } from './DongSearch';
import type { Dong } from '../lib/dongs';
import { uid } from '../lib/record';

export function placeFromDong(kind: Place['kind'], d: Dong): Place {
  return {
    key: kind === 'saved' ? uid('p') : kind,
    kind,
    label: kind === 'home' ? '집' : kind === 'work' ? '회사' : d.name,
    regionName: `${d.parent} ${d.name}`,
    lat: d.lat,
    lon: d.lon,
    lastUsedAt: new Date().toISOString(),
  };
}

// regionName '서울특별시 마포구 서교동' → { name: '서교동', parent: '서울특별시 마포구' }
export function splitRegion(p?: Place) {
  if (!p) return undefined;
  const parts = p.regionName.split(' ');
  return { name: parts[parts.length - 1], parent: parts.slice(0, -1).join(' ') };
}

export function RouteEditor({ value, onChange }: { value: Transport[]; onChange: (t: Transport[]) => void }) {
  return (
    <div className="chips" role="group" aria-label="평소 출퇴근 이동수단">
      {TRANSPORT.map((t) => (
        <button
          key={t.value}
          type="button"
          className="chip"
          aria-pressed={value.includes(t.value)}
          onClick={() => onChange(value.includes(t.value) ? value.filter((x) => x !== t.value) : [...value, t.value])}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

// ── 일터 편집 ─────────────────────────────
// 편집 중에는 고른 동네(place)와, 재택을 풀었을 때 돌아갈 장소 키(awayKey)를 같이 들고 있는다
export type WorkDraft = Workplace & { place?: Place; awayKey: string };

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const DAY_NAME = ['일', '월', '화', '수', '목', '금', '토'];
const TRAVEL = [10, 20, 30, 40, 60, 90];
const travelLabel = (m: number) => (m < 60 ? `${m}분` : m % 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m / 60}시간`);

export function toDrafts(ws: Workplace[]): WorkDraft[] {
  return ws.map((w) => ({ ...w, awayKey: w.placeKey === 'home' ? `work_${w.id}` : w.placeKey }));
}

export function newWorkDraft(existing: WorkDraft[], name = ''): WorkDraft {
  const id = uid('w');
  const used = new Set(existing.map((d) => d.awayKey));
  const key = used.has('work') ? `work_${id}` : 'work';
  return { id, name, placeKey: key, awayKey: key, days: [1, 2, 3, 4, 5], start: '09:00', end: '18:00', route: [], travelMin: 40 };
}

export function draftProblem(d: WorkDraft, places: Place[]): string | null {
  if (!d.name.trim()) return '이름을 적어주세요.';
  if (d.placeKey !== 'home' && !d.place && !places.some((p) => p.key === d.placeKey)) return '동네를 골라주세요.';
  if (!d.days.length) return '일하는 요일을 하나 이상 골라주세요.';
  if (d.start >= d.end) return '끝나는 시간이 시작보다 늦어야 해요.';
  return null;
}

// 편집본 → 저장할 일터 목록 + 새로 고른 장소
export function fromDrafts(ds: WorkDraft[]): { workplaces: Workplace[]; places: Place[] } {
  const places: Place[] = [];
  const workplaces = ds.map(({ place, awayKey: _awayKey, ...w }) => {
    const name = w.name.trim();
    if (place && w.placeKey !== 'home') places.push({ ...place, key: w.placeKey, label: name });
    return { ...w, name };
  });
  return { workplaces, places };
}

function WorkplaceForm({
  d,
  places,
  onChange,
  onRemove,
  showProblem,
}: {
  d: WorkDraft;
  places: Place[];
  onChange: (d: WorkDraft) => void;
  onRemove?: () => void;
  showProblem: boolean;
}) {
  const place = d.place ?? places.find((p) => p.key === d.placeKey);
  const home = d.placeKey === 'home';
  const problem = showProblem ? draftProblem(d, places) : null;
  return (
    <div className="wp-card">
      <div className="wp-head">
        <input
          className="text-input wp-name"
          value={d.name}
          placeholder="이름 (회사, 카페, 학원…)"
          aria-label="일터 이름"
          onChange={(e) => onChange({ ...d, name: e.target.value })}
        />
        {onRemove && (
          <button type="button" className="link-btn" onClick={onRemove}>
            지우기
          </button>
        )}
      </div>
      {!home && (
        <DongSearch
          id={`wp-${d.id}`}
          label="동네"
          selected={splitRegion(place)}
          onSelect={(dong) => onChange({ ...d, place: placeFromDong('work', dong) })}
        />
      )}
      <label className="check-row">
        <input
          type="checkbox"
          checked={home}
          onChange={(e) => onChange({ ...d, placeKey: e.target.checked ? 'home' : d.awayKey })}
        />
        집에서 일해요 (재택)
      </label>

      <span className="label">일하는 요일</span>
      <div className="chips days" role="group" aria-label="일하는 요일">
        {DAY_ORDER.map((n) => (
          <button
            key={n}
            type="button"
            className="chip"
            aria-pressed={d.days.includes(n)}
            onClick={() => onChange({ ...d, days: d.days.includes(n) ? d.days.filter((x) => x !== n) : [...d.days, n] })}
          >
            {DAY_NAME[n]}
          </button>
        ))}
      </div>

      <span className="label">일하는 시간</span>
      <div className="times">
        <input type="time" value={d.start} aria-label="일 시작" onChange={(e) => onChange({ ...d, start: e.target.value })} />
        <span aria-hidden="true">–</span>
        <input type="time" value={d.end} aria-label="일 끝" onChange={(e) => onChange({ ...d, end: e.target.value })} />
      </div>

      {!home && (
        <>
          <span className="label">집에서 가는 데 걸리는 시간</span>
          <div className="chips" role="group" aria-label="가는 데 걸리는 시간">
            {TRAVEL.map((m) => (
              <button key={m} type="button" className="chip" aria-pressed={d.travelMin === m} onClick={() => onChange({ ...d, travelMin: m })}>
                {travelLabel(m)}
              </button>
            ))}
          </div>
          <span className="label">가는 길 이동수단 (여러 개 가능)</span>
          <RouteEditor value={d.route} onChange={(route) => onChange({ ...d, route })} />
        </>
      )}

      <label className="check-row">
        <input type="checkbox" checked={!!d.holidays} onChange={(e) => onChange({ ...d, holidays: e.target.checked })} />
        공휴일에도 일해요
      </label>
      {problem && <p className="error">{problem}</p>}
    </div>
  );
}

export function WorkplacesEditor({
  value,
  places,
  onChange,
  showProblems = false,
}: {
  value: WorkDraft[];
  places: Place[];
  onChange: (v: WorkDraft[]) => void;
  showProblems?: boolean;
}) {
  return (
    <div className="wp-list">
      {value.map((d, i) => (
        <WorkplaceForm
          key={d.id}
          d={d}
          places={places}
          showProblem={showProblems}
          onChange={(nd) => onChange(value.map((x, j) => (j === i ? nd : x)))}
          onRemove={() => onChange(value.filter((_, j) => j !== i))}
        />
      ))}
      <button type="button" className="big-btn" onClick={() => onChange([...value, newWorkDraft(value)])}>
        + 일터 추가 {value.length ? '(투잡·알바)' : ''}
      </button>
    </div>
  );
}

// 점심 시간 (모든 일터 공통): 점심을 통째로 끼고 일하는 날에만 점심 구간이 생긴다
export function LunchEditor({ value, onChange }: { value: { start: string; end: string }; onChange: (v: { start: string; end: string }) => void }) {
  return (
    <div className="times">
      <input type="time" value={value.start} aria-label="점심 시작" onChange={(e) => onChange({ ...value, start: e.target.value })} />
      <span aria-hidden="true">–</span>
      <input type="time" value={value.end} aria-label="점심 끝" onChange={(e) => onChange({ ...value, end: e.target.value })} />
    </div>
  );
}
