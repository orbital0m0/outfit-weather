import { useState } from 'react';
import type { Place, Settings } from '../types';
import { DONG_ATTRIBUTION } from '../lib/dongs';
import { DongSearch } from './DongSearch';
import { SENSITIVITY } from '../lib/constants';
import { RoutineEditor } from './RoutineEditor';
import { LunchEditor, WorkplacesEditor, draftProblem, fromDrafts, placeFromDong, splitRegion, toDrafts, type WorkDraft } from './SetupParts';
import { workplacesOf } from '../lib/record';
import { COVERS, TOSS } from '../lib/flavor';

interface Props {
  places: Place[];
  settings: Settings;
  onPlace: (p: Place) => void;
  onSettings: (s: Settings) => void;
}

export function SettingsScreen({ places, settings, onPlace, onSettings }: Props) {
  const home = places.find((p) => p.kind === 'home');
  const [jobs, setJobs] = useState<WorkDraft[]>(() => toDrafts(workplacesOf(settings)));
  const [lunch, setLunch] = useState(settings.weekdayTimes.lunch);
  const [saved, setSaved] = useState(false);
  const [tried, setTried] = useState(false);
  const jobsOk = jobs.every((d) => !draftProblem(d, places)) && lunch.start < lunch.end;

  const saveJobs = () => {
    if (!jobsOk) {
      setTried(true);
      return;
    }
    const { workplaces, places: newPlaces } = fromDrafts(jobs);
    newPlaces.forEach(onPlace);
    onSettings({
      ...settings,
      workplaces,
      commuteTransports: workplaces[0]?.route ?? settings.commuteTransports,
      weekdayTimes: { ...settings.weekdayTimes, lunch },
    });
    setJobs(toDrafts(workplaces));
    setSaved(true);
  };

  return (
    <>
      <section className="card">
        <h3>집 동네</h3>
        <DongSearch id="set-home" label="집" selected={splitRegion(home)} onSelect={(d) => onPlace(placeFromDong('home', d))} />
        <p className="sub">바꾼 동네는 앞으로의 기록부터 적용돼요. 이미 저장한 기록은 그때 동네 날씨 그대로 남아요.</p>
      </section>

      <section className="card" aria-label="일터">
        <h3>일터</h3>
        <p className="sub">요일·시간대로 그날 출근길·일터·점심·이동·퇴근길을 짜요. 일터가 없는 요일은 쉬는 날이에요.</p>
        <WorkplacesEditor
          value={jobs}
          places={places}
          showProblems={tried}
          onChange={(v) => {
            setJobs(v);
            setSaved(false);
          }}
        />
        <span className="label">점심 시간 (점심을 끼고 일하는 날만)</span>
        <LunchEditor
          value={lunch}
          onChange={(v) => {
            setLunch(v);
            setSaved(false);
          }}
        />
        <div className="row">
          <button type="button" className="big-btn primary" onClick={saveJobs}>
            일터 저장
          </button>
          {saved && <span className="sub" role="status">저장했어요. 다음 새 기록부터 적용돼요.</span>}
          {tried && !jobsOk && <span className="error">빠진 곳을 채워주세요.</span>}
        </div>
      </section>

      <section className="card">
        <h3>추위·더위 타는 정도</h3>
        <div className="chips" role="group" aria-label="추위·더위 타는 정도">
          {SENSITIVITY.map((s) => (
            <button
              key={s.value}
              type="button"
              className="chip"
              aria-pressed={(settings.coldSensitivity ?? 'normal') === s.value}
              onClick={() => onSettings({ ...settings, coldSensitivity: s.value })}
            >
              {s.label}
            </button>
          ))}
        </div>
        <p className="sub">"나에게 체감"의 시작값이에요. 기록이 쌓이면 기록을 더 믿어요.</p>
      </section>

      {TOSS && (
        <section className="card">
          <h3>다이어리 색</h3>
          <div className="chips" role="group" aria-label="다이어리 색">
            {COVERS.map((c) => (
              <button
                key={c.value}
                type="button"
                className="chip cover-chip"
                aria-pressed={(settings.cover ?? 'blue') === c.value}
                onClick={() => onSettings({ ...settings, cover: c.value })}
              >
                <i className="swatch" style={{ background: `linear-gradient(135deg, ${c.main} 50%, ${c.sub} 50%)` }} aria-hidden="true" />
                {c.label}
              </button>
            ))}
          </div>
        </section>
      )}

      {!TOSS && (
        <section className="card">
          <h3>하루 루틴</h3>
          <RoutineEditor value={settings.routines} onChange={(routines) => onSettings({ ...settings, routines })} />
        </section>
      )}

      <section className="card">
        <h3>기본 기록 방식</h3>
        <div className="seg-switch" role="group" aria-label="기본 기록 방식">
          <button type="button" aria-pressed={settings.recordMode === 'photo'} onClick={() => onSettings({ ...settings, recordMode: 'photo' })}>
            사진
          </button>
          <button type="button" aria-pressed={settings.recordMode === 'memo'} onClick={() => onSettings({ ...settings, recordMode: 'memo' })}>
            메모
          </button>
        </div>
      </section>

      <p className="fineprint">
        날씨: Open-Meteo (open-meteo.com). {DONG_ATTRIBUTION}
      </p>
    </>
  );
}
