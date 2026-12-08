import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import type { DailyLog, Segment } from '../types';
import { formatDate, fromYMD, toYMD } from '../lib/dates';
import type { getStore } from '../lib/db';

type Store = Awaited<ReturnType<typeof getStore>>;

const DOW = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const MONTH = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const pad = (n: number) => String(n).padStart(2, '0');

// 형광펜 색: 구간 순서대로 돌려 쓴다 (리훈 데일리 타임테이블 막대 느낌)
export const HIGHLIGHT = ['#f4a3aa', '#f3df7c', '#a9c8f0', '#cdea93', '#c3bdf0', '#cfcac4'];

// 플래너식 날짜 머리: "12. 08" 아래 "/ TUESDAY"
export function PlannerDate({ ymd }: { ymd: string }) {
  const d = fromYMD(ymd);
  return (
    <h2 className="p-date" aria-label={formatDate(ymd)}>
      <span className="p-md" aria-hidden="true">
        {pad(d.getMonth() + 1)}. {pad(d.getDate())}
      </span>
      <span className="p-dow" aria-hidden="true">
        / {DOW[d.getDay()]}
      </span>
    </h2>
  );
}

export function YearMonth({ date = new Date() }: { date?: Date }) {
  return (
    <span className="p-ym" aria-hidden="true">
      {date.getFullYear()} {MONTH[date.getMonth()]}
    </span>
  );
}

// 오른쪽 가장자리 월 인덱스 (장식): 이번 달만 하얀 탭
export function MonthIndex({ month }: { month: number }) {
  return (
    <div className="month-index" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <span key={i} className={i + 1 === month ? 'on' : undefined}>
          {i + 1}
        </span>
      ))}
    </div>
  );
}

// 시간 눈금 + 형광펜 막대: 구간이 하루 중 언제인지
const FROM = 6;
const TO = 24;
const toH = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h + m / 60;
};
export function TimeBars({ segs }: { segs: Segment[] }) {
  const span = TO - FROM;
  const pos = (h: number) => `${((Math.min(Math.max(h, FROM), TO) - FROM) / span) * 100}%`;
  return (
    <div className="tbars" aria-hidden="true">
      <div className="tb-ruler">
        {Array.from({ length: span }, (_, i) => (
          <span key={i}>{((FROM + i) % 12) || 12}</span>
        ))}
      </div>
      <div className="tb-track">
        {[12, 18].map((h) => (
          <i key={h} className="tb-noon" style={{ left: pos(h) }} />
        ))}
        {segs.map((s, i) => {
          const a = toH(s.start);
          const b = Math.max(toH(s.end), a + 0.5);
          return (
            <span
              key={s.id}
              className={`tb-bar${i % 2 ? ' low' : ''}${s.setting === 'indoor' ? ' indoor' : ''}`}
              style={{ left: pos(a), width: `calc(${pos(b)} - ${pos(a)})`, '--hl': HIGHLIGHT[i % HIGHLIGHT.length] } as CSSProperties}
            >
              <em>{s.label}</em>
            </span>
          );
        })}
      </div>
    </div>
  );
}

// 미니 달력: 기록한 날에 체감 점, 오늘은 동그라미. 누르면 그날 기록으로 간다
export function MiniCalendar({ store, onOpen }: { store: Store; onOpen: (date: string) => void }) {
  const today = toYMD(new Date());
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [logs, setLogs] = useState<DailyLog[]>([]);
  useEffect(() => {
    store.allLogs().then(setLogs);
  }, [store]);
  const byDate = useMemo(() => new Map(logs.map((l) => [l.date, l])), [logs]);

  const first = fromYMD(`${month}-01`);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: first.getDay() }, () => null),
    ...Array.from({ length: days }, (_, i) => `${month}-${pad(i + 1)}`),
  ];
  const shift = (n: number) => {
    const d = new Date(first.getFullYear(), first.getMonth() + n, 1);
    setMonth(toYMD(d).slice(0, 7));
  };
  const tone = (l?: DailyLog) => {
    if (!l) return '';
    if (l.status === 'home') return 'home';
    const cs = l.segments.map((s) => s.comfort).filter((c): c is NonNullable<typeof c> => c != null);
    if (!cs.length) return 'logged';
    const avg = cs.reduce<number>((a, b) => a + b, 0) / cs.length;
    return avg <= -0.5 ? 'cold' : avg >= 0.5 ? 'hot' : 'ok';
  };

  return (
    <section className="card mini-cal" aria-label="기록 달력">
      <div className="mc-head">
        <button type="button" className="mc-arrow" aria-label="이전 달" onClick={() => shift(-1)}>
          ‹
        </button>
        <strong>
          {first.getFullYear()} <em>{MONTH[first.getMonth()]}</em>
        </strong>
        <button
          type="button"
          className="mc-arrow"
          aria-label="다음 달"
          disabled={month >= today.slice(0, 7)}
          onClick={() => shift(1)}
        >
          ›
        </button>
      </div>
      <div className="mc-grid" role="grid">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <span key={i} className={`mc-dow${i === 0 ? ' sun' : ''}`}>
            {d}
          </span>
        ))}
        {cells.map((ymd, i) => {
          if (!ymd) return <span key={i} />;
          const l = byDate.get(ymd);
          const t = tone(l);
          const isSun = fromYMD(ymd).getDay() === 0;
          return (
            <button
              key={ymd}
              type="button"
              className={`mc-day${isSun ? ' sun' : ''}${ymd === today ? ' today' : ''}`}
              disabled={ymd > today}
              aria-label={`${formatDate(ymd)}${l ? ' 기록 있음' : ''}`}
              onClick={() => onOpen(ymd)}
            >
              {Number(ymd.slice(8))}
              {t && <i className={`mc-dot ${t}`} />}
            </button>
          );
        })}
      </div>
      <p className="mc-legend">
        <span><i className="mc-dot cold" />추웠던 날</span>
        <span><i className="mc-dot ok" />딱 좋은 날</span>
        <span><i className="mc-dot hot" />더웠던 날</span>
      </p>
    </section>
  );
}

