import { useEffect, useMemo, useRef, useState } from 'react';
import type { Place, Settings } from './types';
import { DEFAULT_SETTINGS, getStore } from './lib/db';
import { toYMD } from './lib/dates';
import type { Dong } from './lib/dongs';
import { RecordScreen } from './components/RecordScreen';
import { HomeScreen } from './components/HomeScreen';
import { TodoScreen } from './components/TodoScreen';
import { ReviewScreen } from './components/ReviewScreen';
import { Onboarding } from './components/Onboarding';
import { SettingsScreen } from './components/SettingsScreen';
import { placeFromDong } from './components/SetupParts';
import { Icon, type IconName } from './components/Icon';
import { TOSS, applyCover } from './lib/flavor';
import { MonthIndex, YearMonth } from './components/Planner';
import { onTossBack } from './lib/tossBridge';

type Store = Awaited<ReturnType<typeof getStore>>;
type Tab = 'home' | 'record' | 'todo' | 'review' | 'settings';

const RECENT_LIMIT = 3;

const TABS: { id: Tab; label: string; icon: IconName }[] = TOSS
  ? [
      { id: 'home', label: '오늘', icon: 'home' },
      { id: 'record', label: '기록', icon: 'hanger' },
      { id: 'review', label: '돌아보기', icon: 'calendar' },
      { id: 'settings', label: '설정', icon: 'sliders' },
    ]
  : [
      { id: 'home', label: '오늘', icon: 'home' },
      { id: 'record', label: '옷차림', icon: 'hanger' },
      { id: 'todo', label: '할 일', icon: 'todo' },
      { id: 'review', label: '돌아보기', icon: 'calendar' },
      { id: 'settings', label: '설정', icon: 'sliders' },
    ];

export default function App() {
  const [store, setStore] = useState<Store | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [places, setPlaces] = useState<Place[]>([]);
  const [tab, setTab] = useState<Tab>('home');
  const [date, setDate] = useState(toYMD(new Date()));
  const [dir, setDir] = useState<'left' | 'right' | 'none'>('none');

  useEffect(() => {
    getStore().then(async (s) => {
      setSettings(await s.getSettings());
      setPlaces(await s.getPlaces());
      setStore(s);
    });
  }, []);

  useEffect(() => {
    if (TOSS) applyCover(settings.cover);
  }, [settings.cover]);

  // 토스 뒤로가기: 지나온 탭으로 돌아가고, 처음 화면(오늘)에서 누르면 미니앱을 닫는다
  const tabHistory = useRef<Tab[]>([]);
  const tabRef = useRef(tab);
  tabRef.current = tab;
  useEffect(
    () =>
      onTossBack(() => {
        const prev = tabHistory.current.pop() ?? (tabRef.current !== 'home' ? 'home' : undefined);
        if (!prev) return false;
        setDir('left');
        setTab(prev);
        window.scrollTo({ top: 0 });
        return true;
      }),
    [],
  );

  // 구간 카드에 보여줄 장소: 집, 회사, 최근에 쓴 다른 장소 몇 곳
  const chipPlaces = useMemo(() => {
    const home = places.find((p) => p.kind === 'home');
    const works = places.filter((p) => p.kind === 'work');
    const recent = places.filter((p) => p.kind === 'saved').slice(0, RECENT_LIMIT);
    return [home, ...works, ...recent].filter((p): p is Place => !!p);
  }, [places]);

  const changeSettings = (s: Settings) => {
    setSettings(s);
    store?.putSettings(s);
  };

  const upsertPlace = (p: Place) => {
    setPlaces((prev) => [p, ...prev.filter((x) => x.key !== p.key)]);
    store?.putPlace(p);
  };

  const addSavedPlace = (d: Dong): Place => {
    const regionName = `${d.parent} ${d.name}`;
    const existing = places.find((p) => p.kind === 'saved' && p.regionName === regionName);
    const place = existing ? { ...existing, lastUsedAt: new Date().toISOString() } : placeFromDong('saved', d);
    upsertPlace(place);
    return place;
  };

  if (!store) {
    return (
      <main className="app no-nav">
        <p className="empty">불러오는 중…</p>
      </main>
    );
  }

  if (!settings.onboarded || !places.some((p) => p.kind === 'home')) {
    return (
      <main className="app no-nav">
        <header className="topbar">
          <span className="brand">그날의 옷</span>
        </header>
        <h1 className="page-title">처음 설정</h1>
        <p className="sub ob-intro">
          그날 입은 옷과 더웠는지 추웠는지를 남겨두면, 비슷한 날씨가 왔을 때 다시 꺼내 볼 수 있어요. 먼저 동네부터 알려주세요.
        </p>
        <Onboarding
          settings={settings}
          onDone={(ps, s) => {
            ps.forEach(upsertPlace);
            changeSettings(s);
            setTab('home');
          }}
        />
      </main>
    );
  }

  const go = (t: Tab, opts?: { today?: boolean }) => {
    if (opts?.today) setDate(toYMD(new Date()));
    if (t === tab) return;
    setDir(TABS.findIndex((x) => x.id === t) > TABS.findIndex((x) => x.id === tab) ? 'right' : 'left');
    tabHistory.current = [...tabHistory.current.filter((x) => x !== tab), tab].slice(-4);
    setTab(t);
    window.scrollTo({ top: 0 });
  };

  return (
    <main className={`app${TOSS && tab === 'record' ? ' has-index' : ''}`}>
      <header className="topbar">
        <span className="brand">그날의 옷</span>
        {TOSS && <YearMonth />}
      </header>

      {!store.persistent && (
        <p className="notice">이 화면에서는 기록이 임시로만 저장돼요. 새로고침하면 사라질 수 있어요.</p>
      )}

      <div className="page" key={tab} data-dir={dir}>
        {tab === 'home' && (
          <HomeScreen store={store} places={chipPlaces} settings={settings} onSettings={changeSettings} onGoRecord={() => go('record', { today: true })} />
        )}
        {tab === 'record' && (
          <RecordScreen
            store={store}
            places={chipPlaces}
            settings={settings}
            onSettings={changeSettings}
            date={date}
            onDate={setDate}
            onAddPlace={addSavedPlace}
          />
        )}
        {!TOSS && tab === 'todo' && <TodoScreen store={store} />}
        {tab === 'review' && (
          <ReviewScreen
            store={store}
            routines={settings.routines}
            onOpenLog={(d) => {
              setDate(d);
              go('record');
            }}
          />
        )}
        {tab === 'settings' && (
          <>
            <h1 className="page-title">설정</h1>
            <SettingsScreen
              places={places}
              settings={settings}
              onPlace={upsertPlace}
              onSettings={changeSettings}
            />
          </>
        )}
      </div>

      {TOSS && tab === 'record' && <MonthIndex month={Number(date.slice(5, 7))} />}

      <nav className="tabbar" aria-label="화면">
        <div className="inner" style={{ gridTemplateColumns: `repeat(${TABS.length}, minmax(0, 1fr))` }}>
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-current={tab === t.id ? 'page' : undefined}
              onClick={() => go(t.id, { today: t.id === 'record' })}
            >
              {!TOSS && (
                <span className="ico">
                  <Icon name={t.icon} />
                </span>
              )}
              {t.label}
            </button>
          ))}
        </div>
      </nav>
    </main>
  );
}
