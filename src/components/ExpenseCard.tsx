import { useEffect, useState } from 'react';
import type { Expense, ExpenseCategory } from '../types';
import { EXPENSE_CATEGORIES, categoryLabel, monthStartOf, weekStartOf, won } from '../lib/life';
import { uid } from '../lib/record';
import type { getStore } from '../lib/db';
import { Icon } from './Icon';

type Store = Awaited<ReturnType<typeof getStore>>;

interface Props {
  store: Store;
  date: string;
}

// 오늘 지출: 바로 적고, 오늘·이번 주·이번 달 합계를 보여준다
export function ExpenseCard({ store, date }: Props) {
  const [items, setItems] = useState<Expense[] | null>(null); // 이번 달 전체
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('food');
  const [memo, setMemo] = useState('');
  const [error, setError] = useState('');

  const monthStart = monthStartOf(date);
  const weekStart = weekStartOf(date);
  const from = weekStart < monthStart ? weekStart : monthStart;

  useEffect(() => {
    store.expensesBetween(from, date).then(setItems);
  }, [store, from, date]);

  if (!items) return null;

  const sum = (list: Expense[]) => list.reduce((s, e) => s + e.amount, 0);
  const today = items.filter((e) => e.date === date);
  const week = items.filter((e) => e.date >= weekStart);
  const month = items.filter((e) => e.date >= monthStart);

  const add = async () => {
    const n = Number(amount.replace(/[^\d]/g, ''));
    if (!n) {
      setError('금액을 숫자로 적어주세요.');
      return;
    }
    const e: Expense = { id: uid('e'), date, amount: n, category, memo: memo.trim() || undefined, createdAt: new Date().toISOString() };
    // 입력칸은 바로 비워서 연달아 적을 수 있게 하고, 목록은 저장 뒤 앞에 붙인다
    setAmount('');
    setMemo('');
    setError('');
    await store.putExpense(e);
    setItems((prev) => [e, ...(prev ?? [])]);
  };

  const remove = async (id: string) => {
    await store.removeExpense(id);
    setItems((prev) => (prev ?? []).filter((e) => e.id !== id));
  };

  return (
    <section className="card expense-card" aria-label="오늘 지출">
      <div className="row between">
        <h3>오늘 지출</h3>
        <strong className="money-big">{won(sum(today))}</strong>
      </div>
      <div className="money-sub">
        <span>
          이번 주 <b>{won(sum(week))}</b>
        </span>
        <span>
          {Number(date.slice(5, 7))}월 <b>{won(sum(month))}</b>
        </span>
      </div>

      <form
        className="ex-form"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <div className="ex-inputs">
          <input
            id="ex-amount"
            className="text-input ex-amount"
            inputMode="numeric"
            placeholder="금액"
            aria-label="금액 (원)"
            value={amount}
            onChange={(e) => {
              const digits = e.target.value.replace(/[^\d]/g, '');
              setAmount(digits ? Number(digits).toLocaleString('ko-KR') : '');
              setError('');
            }}
          />
          <input id="ex-memo" className="text-input" placeholder="메모 (점심 김밥)" aria-label="메모" value={memo} onChange={(e) => setMemo(e.target.value)} />
        </div>
        <div className="chips" role="group" aria-label="분류">
          {EXPENSE_CATEGORIES.map((c) => (
            <button key={c.value} type="button" className="chip" aria-pressed={category === c.value} onClick={() => setCategory(c.value)}>
              {c.label}
            </button>
          ))}
        </div>
        {error && <p className="error">{error}</p>}
        <button type="submit" className="big-btn primary">
          지출 추가
        </button>
      </form>

      {today.length > 0 && (
        <ul className="ex-list">
          {today.map((e) => (
            <li key={e.id} className="ex-row">
              <span className="ex-cat">{categoryLabel(e.category)}</span>
              <span className="ex-memo">{e.memo ?? ''}</span>
              <span className="ex-amt">{won(e.amount)}</span>
              <button type="button" className="icon-btn sm" aria-label={`${won(e.amount)} 지우기`} onClick={() => remove(e.id)}>
                <Icon name="x" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
