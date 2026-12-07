import { useEffect, useState } from 'react';
import type { RoutineDay, RoutineEntry, RoutineItem } from '../types';
import { doneCount, emptyEntry } from '../lib/life';
import type { getStore } from '../lib/db';
import { Icon } from './Icon';

type Store = Awaited<ReturnType<typeof getStore>>;

interface Props {
  store: Store;
  date: string;
  routines: RoutineItem[];
}

// 오늘 루틴 체크. 바꿀 때마다 바로 기기에 저장한다.
export function RoutineCard({ store, date, routines }: Props) {
  const [day, setDay] = useState<RoutineDay | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    store.getRoutineDay(date).then((d) => setDay(d ?? { date, items: {} }));
  }, [store, date]);

  if (!day) return null;

  const entry = (id: string): RoutineEntry => day.items[id] ?? emptyEntry();
  const save = (id: string, patch: Partial<RoutineEntry>) => {
    const next = { ...day, items: { ...day.items, [id]: { ...entry(id), ...patch } } };
    setDay(next);
    store.putRoutineDay(next);
  };

  const done = doneCount(day, routines);

  return (
    <section className="card routine-card" aria-label="오늘 루틴">
      <div className="row between">
        <h3>오늘 루틴</h3>
        <span className="progress-text">
          {done}/{routines.length}
        </span>
      </div>
      <div className="progress" aria-hidden="true">
        <span style={{ width: `${routines.length ? (done / routines.length) * 100 : 0}%` }} />
      </div>

      <ul className="rt-list">
        {routines.map((r) => {
          const e = entry(r.id);
          const writable = !!r.fields?.length || !!r.note;
          const expanded = open === r.id;
          const filled = r.fields ? (e.fields ?? []).filter((f) => f?.trim()).length : 0;
          return (
            <li key={r.id} className={`ck-item rt-item${e.done ? ' on' : ''}`}>
              <div className="rt-main">
                <button type="button" className="ck-toggle" aria-pressed={e.done} onClick={() => save(r.id, { done: !e.done })}>
                  <span className="ck-box" aria-hidden="true">
                    {e.done && <Icon name="check" />}
                  </span>
                  <span className="rt-text">
                    <span className="rt-title">{r.title}</span>
                    {r.hint && <span className="rt-hint">{r.hint}</span>}
                    {!expanded && e.note && <span className="rt-hint rt-note">{e.note}</span>}
                    {!expanded && r.fields && filled > 0 && (
                      <span className="rt-hint rt-note">
                        {filled}/{r.fields.length}줄 적음
                      </span>
                    )}
                  </span>
                </button>
                {r.counter && (
                  <div className="stepper" role="group" aria-label={`${r.counter} 횟수`}>
                    <button
                      type="button"
                      aria-label={`${r.counter} 한 번 빼기`}
                      disabled={!e.count}
                      onClick={() => save(r.id, { count: Math.max(0, (e.count ?? 0) - 1) })}
                    >
                      <Icon name="minus" />
                    </button>
                    <span className="stepper-val">
                      {r.counter} <b>{e.count ?? 0}</b>
                      {r.unit ?? '번'}
                    </span>
                    <button type="button" aria-label={`${r.counter} 한 번 더하기`} onClick={() => save(r.id, { count: (e.count ?? 0) + 1 })}>
                      <Icon name="plus" />
                    </button>
                  </div>
                )}
                {writable && (
                  <button type="button" className="link-btn" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : r.id)}>
                    {expanded ? '닫기' : '적기'}
                  </button>
                )}
              </div>

              {expanded && r.fields && (
                <div className="rt-fields">
                  {r.fields.map((label, i) => (
                    <label key={label} className="rt-field">
                      <span>{label}</span>
                      <input
                        id={`${date}-${r.id}-${i}`}
                        className="text-input"
                        value={e.fields?.[i] ?? ''}
                        onChange={(ev) => {
                          const fields = [...(e.fields ?? r.fields!.map(() => ''))];
                          fields[i] = ev.target.value;
                          const all = fields.every((f) => f.trim());
                          save(r.id, { fields, done: all ? true : e.done });
                        }}
                      />
                    </label>
                  ))}
                </div>
              )}
              {expanded && r.note && !r.fields && (
                <div className="rt-fields">
                  <input
                    id={`${date}-${r.id}-note`}
                    className="text-input"
                    placeholder={r.note}
                    aria-label={r.note}
                    value={e.note ?? ''}
                    onChange={(ev) => save(r.id, { note: ev.target.value, done: ev.target.value.trim() ? true : e.done })}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {routines.length === 0 && <p className="sub">설정에서 루틴을 추가해 보세요.</p>}
    </section>
  );
}
