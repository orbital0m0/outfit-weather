import { useEffect, useState } from 'react';
import type { Expense, RoutineDay, RoutineItem } from '../types';
import { addDays, fromYMD, toYMD } from '../lib/dates';
import { EXPENSE_CATEGORIES, categoryLabel, monthStartOf, weekStartOf, won } from '../lib/life';
import type { getStore } from '../lib/db';
import { LogList } from './LogList';
import { TOSS } from '../lib/flavor';
import { MiniCalendar } from './Planner';

type Store = Awaited<ReturnType<typeof getStore>>;
type View = 'outfit' | 'money' | 'routine';

interface Props {
  store: Store;
  routines: RoutineItem[];
  onOpenLog: (date: string) => void;
}

export function ReviewScreen({ store, routines, onOpenLog }: Props) {
  const [view, setView] = useState<View>('outfit');
  if (TOSS)
    return (
      <>
        <h1 className="page-title">돌아보기</h1>
        <MiniCalendar store={store} onOpen={onOpenLog} />
        <h3 className="section-title">기록한 날</h3>
        <LogList store={store} onOpen={onOpenLog} />
      </>
    );
  return (
    <>
      <h1 className="page-title">돌아보기</h1>
      <div className="seg-switch wide" role="group" aria-label="돌아볼 항목">
        <button type="button" aria-pressed={view === 'outfit'} onClick={() => setView('outfit')}>
          옷차림
        </button>
        <button type="button" aria-pressed={view === 'money'} onClick={() => setView('money')}>
          지출
        </button>
        <button type="button" aria-pressed={view === 'routine'} onClick={() => setView('routine')}>
          루틴
        </button>
      </div>
      {view === 'outfit' && <LogList store={store} onOpen={onOpenLog} />}
      {view === 'money' && <MoneyReview store={store} />}
      {view === 'routine' && <RoutineReview store={store} routines={routines} />}
    </>
  );
}

function MoneyReview({ store }: { store: Store }) {
  const today = toYMD(new Date());
  const [month, setMonth] = useState(monthStartOf(today));
  const [items, setItems] = useState<Expense[] | null>(null);

  const d = fromYMD(month);
  const monthEnd = toYMD(new Date(d.getFullYear(), d.getMonth() + 1, 0));
  const isThisMonth = month === monthStartOf(today);

  useEffect(() => {
    store.expensesBetween(month, monthEnd).then(setItems);
  }, [store, month, monthEnd]);

  if (!items) return <p className="empty">불러오는 중…</p>;

  const total = items.reduce((s, e) => s + e.amount, 0);
  const weekStart = weekStartOf(today);
  const weekTotal = isThisMonth ? items.filter((e) => e.date >= weekStart).reduce((s, e) => s + e.amount, 0) : null;
  const byCat = EXPENSE_CATEGORIES.map((c) => ({ ...c, sum: items.filter((e) => e.category === c.value).reduce((s, e) => s + e.amount, 0) }))
    .filter((c) => c.sum > 0)
    .sort((a, b) => b.sum - a.sum);
  const max = byCat[0]?.sum ?? 1;
  const byDate = new Map<string, Expense[]>();
  items.forEach((e) => byDate.set(e.date, [...(byDate.get(e.date) ?? []), e]));

  const shift = (n: number) => setMonth(toYMD(new Date(d.getFullYear(), d.getMonth() + n, 1)));

  return (
    <>
      <section className="card" aria-label="월 지출 합계">
        <div className="row between">
          <button type="button" className="link-btn" onClick={() => shift(-1)}>
            지난달
          </button>
          <h3>
            {d.getFullYear()}년 {d.getMonth() + 1}월
          </h3>
          <button type="button" className="link-btn" disabled={isThisMonth} onClick={() => shift(1)}>
            다음 달
          </button>
        </div>
        <div className="money-total">
          <strong>{won(total)}</strong>
          {weekTotal != null && <span>이번 주 {won(weekTotal)}</span>}
        </div>
        {byCat.length > 0 ? (
          <ul className="cat-bars">
            {byCat.map((c) => (
              <li key={c.value}>
                <span className="cb-name">{c.label}</span>
                <span className="cb-bar">
                  <span style={{ width: `${(c.sum / max) * 100}%` }} />
                </span>
                <span className="cb-amt">{won(c.sum)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="sub">이 달에 적은 지출이 없어요. 오늘 화면에서 바로 적을 수 있어요.</p>
        )}
      </section>

      {[...byDate.entries()].map(([date, list]) => (
        <section key={date} className="card ex-day" aria-label={`${date} 지출`}>
          <div className="row between">
            <h3>
              {Number(date.slice(5, 7))}월 {Number(date.slice(8))}일
            </h3>
            <strong>{won(list.reduce((s, e) => s + e.amount, 0))}</strong>
          </div>
          <ul className="ex-list">
            {list.map((e) => (
              <li key={e.id} className="ex-row no-del">
                <span className="ex-cat">{categoryLabel(e.category)}</span>
                <span className="ex-memo">{e.memo ?? ''}</span>
                <span className="ex-amt">{won(e.amount)}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

const DOW = ['일', '월', '화', '수', '목', '금', '토'];

function RoutineReview({ store, routines }: { store: Store; routines: RoutineItem[] }) {
  const today = toYMD(new Date());
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const [logs, setLogs] = useState<Record<string, RoutineDay> | null>(null);

  useEffect(() => {
    store.routineDaysBetween(days[0], today).then((list) => setLogs(Object.fromEntries(list.map((d) => [d.date, d]))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, today]);

  if (!logs) return <p className="empty">불러오는 중…</p>;

  return (
    <section className="card" aria-label="최근 7일 루틴">
      <h3>최근 7일</h3>
      <div className="rt-grid-wrap">
        <table className="rt-grid">
          <thead>
            <tr>
              <th scope="col" className="rg-name">
                루틴
              </th>
              {days.map((d) => (
                <th key={d} scope="col" className={d === today ? 'is-today' : ''}>
                  {DOW[fromYMD(d).getDay()]}
                  <small>{Number(d.slice(8))}</small>
                </th>
              ))}
              <th scope="col">횟수</th>
            </tr>
          </thead>
          <tbody>
            {routines.map((r) => {
              const n = days.filter((d) => logs[d]?.items[r.id]?.done).length;
              return (
                <tr key={r.id}>
                  <th scope="row" className="rg-name">
                    {r.title}
                  </th>
                  {days.map((d) => {
                    const e = logs[d]?.items[r.id];
                    return (
                      <td key={d} aria-label={`${d} ${e?.done ? '함' : '안 함'}`}>
                        <span className={`rg-dot${e?.done ? ' on' : ''}`} />
                      </td>
                    );
                  })}
                  <td className="rg-count">{n}/7</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
