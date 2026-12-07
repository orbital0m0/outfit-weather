import { useEffect, useState } from 'react';
import type { TodoItem, TodoWeek } from '../types';
import { addDays, toYMD } from '../lib/dates';
import { weekLabel, weekStartOf } from '../lib/life';
import { uid } from '../lib/record';
import type { getStore } from '../lib/db';
import { Icon } from './Icon';

type Store = Awaited<ReturnType<typeof getStore>>;

// 주간 할 일: 주마다 새 목록, 지난주에 못 끝낸 건 한 번에 가져온다
export function TodoScreen({ store }: { store: Store }) {
  const thisWeek = weekStartOf(toYMD(new Date()));
  const [weekStart, setWeekStart] = useState(thisWeek);
  const [week, setWeek] = useState<TodoWeek | null>(null);
  const [prev, setPrev] = useState<TodoWeek | null>(null);
  const [text, setText] = useState('');

  const prevStart = addDays(weekStart, -7);

  useEffect(() => {
    let alive = true;
    Promise.all([store.getTodoWeek(weekStart), store.getTodoWeek(prevStart)]).then(([w, p]) => {
      if (!alive) return;
      setWeek(w ?? { weekStart, items: [] });
      setPrev(p ?? null);
    });
    return () => {
      alive = false;
    };
  }, [store, weekStart, prevStart]);

  if (!week) return <p className="empty">불러오는 중…</p>;

  const save = (items: TodoItem[]) => {
    const next = { ...week, items };
    setWeek(next);
    store.putTodoWeek(next);
  };
  const add = () => {
    const t = text.trim();
    if (!t) return;
    save([...week.items, { id: uid('t'), text: t, done: false }]);
    setText('');
  };

  const leftover = prev?.items.filter((i) => !i.done && !i.moved) ?? [];
  const carryOver = () => {
    if (!prev) return;
    const moved = leftover.map((i) => ({ id: uid('t'), text: i.text, done: false, carriedFrom: prev.weekStart }));
    save([...week.items, ...moved]);
    const p = { ...prev, items: prev.items.map((i) => (!i.done && !i.moved ? { ...i, moved: true } : i)) };
    setPrev(p);
    store.putTodoWeek(p);
  };

  const active = week.items.filter((i) => !i.moved);
  const done = active.filter((i) => i.done).length;
  const isThis = weekStart === thisWeek;

  return (
    <>
      <div className="date-nav">
        <div className="date-text">
          <h1 className="page-title">할 일</h1>
          <span className="kind">
            {weekLabel(weekStart)}
            {isThis && <span className="today-tag">이번 주</span>}
          </span>
        </div>
        <div className="date-arrows">
          <button type="button" className="icon-btn" aria-label="지난주" onClick={() => setWeekStart(addDays(weekStart, -7))}>
            <Icon name="left" />
          </button>
          <button type="button" className="icon-btn" aria-label="다음 주" onClick={() => setWeekStart(addDays(weekStart, 7))}>
            <Icon name="right" />
          </button>
        </div>
      </div>

      {leftover.length > 0 && (
        <section className="card status-card home" aria-label="지난주 남은 일">
          <h3>지난주에 못 끝낸 일 {leftover.length}개</h3>
          <p className="sub">{leftover.map((i) => i.text).join(', ')}</p>
          <div className="row">
            <button type="button" className="big-btn primary" onClick={carryOver}>
              이번 주로 가져오기
            </button>
          </div>
        </section>
      )}

      <section className="card" aria-label="이번 주 할 일">
        <div className="row between">
          <h3>{isThis ? '이번 주 할 일' : '이 주의 할 일'}</h3>
          {active.length > 0 && (
            <span className="progress-text">
              {done}/{active.length}
            </span>
          )}
        </div>
        {active.length > 0 && (
          <div className="progress" aria-hidden="true">
            <span style={{ width: `${(done / active.length) * 100}%` }} />
          </div>
        )}

        <form
          className="add-tag"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <input id="todo-new" value={text} onChange={(e) => setText(e.target.value)} placeholder="할 일 적기 (치과 예약)" aria-label="새 할 일" />
          <button type="submit" className="chip">
            추가
          </button>
        </form>

        {week.items.length === 0 ? (
          <p className="sub">이번 주에 꼭 할 일을 적어두세요. 끝내면 체크하면 돼요.</p>
        ) : (
          <ul className="ck-list">
            {week.items.map((it) => (
              <li key={it.id} className={`ck-item${it.done ? ' on' : ''}${it.moved ? ' moved' : ''}`}>
                <div className="ck-main">
                  <button
                    type="button"
                    className="ck-toggle"
                    aria-pressed={it.done}
                    disabled={it.moved}
                    onClick={() => save(week.items.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)))}
                  >
                    <span className="ck-box" aria-hidden="true">
                      {it.done && <Icon name="check" />}
                    </span>
                    <span className="ck-label">
                      {it.text}
                      {it.carriedFrom && <em className="ck-tag">지난주에서</em>}
                      {it.moved && <em className="ck-tag muted">다음 주로 넘김</em>}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="icon-btn sm"
                    aria-label={`${it.text} 지우기`}
                    onClick={() => save(week.items.filter((x) => x.id !== it.id))}
                  >
                    <Icon name="x" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
