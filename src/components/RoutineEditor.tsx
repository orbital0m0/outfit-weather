import { useState } from 'react';
import type { RoutineItem } from '../types';
import { DEFAULT_ROUTINES } from '../lib/life';
import { uid } from '../lib/record';
import { Icon } from './Icon';

interface Props {
  value: RoutineItem[];
  onChange: (v: RoutineItem[]) => void;
}

// 설정의 루틴 편집: 이름 바꾸기, 순서 바꾸기, 지우기, 추가하기
export function RoutineEditor({ value, onChange }: Props) {
  const [title, setTitle] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const update = (id: string, patch: Partial<RoutineItem>) => onChange(value.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const add = () => {
    const t = title.trim();
    if (!t) return;
    onChange([...value, { id: uid('r'), title: t, note: '메모' }]);
    setTitle('');
  };

  return (
    <div className="rt-editor">
      <ul className="rte-list">
        {value.map((r, i) => (
          <li key={r.id} className="rte-row">
            <input
              id={`rte-${r.id}`}
              className="text-input"
              value={r.title}
              aria-label={`${i + 1}번째 루틴 이름`}
              onChange={(e) => update(r.id, { title: e.target.value })}
            />
            <div className="rte-actions">
              <button type="button" className="icon-btn sm" aria-label="위로" disabled={i === 0} onClick={() => move(i, -1)}>
                <Icon name="up" />
              </button>
              <button type="button" className="icon-btn sm" aria-label="아래로" disabled={i === value.length - 1} onClick={() => move(i, 1)}>
                <Icon name="down" />
              </button>
              {confirmId === r.id ? (
                <button
                  type="button"
                  className="chip danger"
                  onClick={() => {
                    onChange(value.filter((x) => x.id !== r.id));
                    setConfirmId(null);
                  }}
                >
                  지우기
                </button>
              ) : (
                <button type="button" className="icon-btn sm" aria-label={`${r.title} 지우기`} onClick={() => setConfirmId(r.id)}>
                  <Icon name="x" />
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <form
        className="add-tag"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input id="rte-new" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="새 루틴 (스트레칭 5분)" aria-label="새 루틴 이름" />
        <button type="submit" className="chip">
          추가
        </button>
      </form>
      <p className="sub">이름을 바꾸거나 지워도 지난 기록은 그대로 남아요.</p>
      {value.length < DEFAULT_ROUTINES.length && (
        <button
          type="button"
          className="link-btn"
          style={{ alignSelf: 'flex-start' }}
          onClick={() => onChange([...value, ...DEFAULT_ROUTINES.filter((d) => !value.some((v) => v.id === d.id))])}
        >
          처음 루틴 중 지운 것 다시 넣기
        </button>
      )}
    </div>
  );
}
