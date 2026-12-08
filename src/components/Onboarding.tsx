import { useState } from 'react';
import type { ColdSensitivity, Place, Settings } from '../types';
import { SENSITIVITY } from '../lib/constants';
import { DONG_ATTRIBUTION } from '../lib/dongs';
import { DongSearch } from './DongSearch';
import { WorkplacesEditor, draftProblem, fromDrafts, newWorkDraft, placeFromDong, splitRegion, type WorkDraft } from './SetupParts';

interface Props {
  settings: Settings;
  onDone: (places: Place[], settings: Settings) => void;
}

const STEPS = ['집', '일터', '체감'] as const;

export function Onboarding({ settings, onDone }: Props) {
  const [step, setStep] = useState(0);
  const [home, setHome] = useState<Place>();
  const [jobs, setJobs] = useState<WorkDraft[]>(() => [newWorkDraft([], '회사')]);
  const [noWork, setNoWork] = useState(false);
  const [tried, setTried] = useState(false);
  const [sens, setSens] = useState<ColdSensitivity | undefined>(settings.coldSensitivity);

  const jobsOk = noWork || (jobs.length > 0 && jobs.every((d) => !draftProblem(d, [])));
  const canNext = [!!home, true, true][step];
  const last = step === STEPS.length - 1;

  const next = () => {
    if (step === 1 && !jobsOk) {
      setTried(true);
      return;
    }
    setStep(step + 1);
  };

  const finish = () => {
    if (!home) return;
    const { workplaces, places } = noWork ? { workplaces: [], places: [] } : fromDrafts(jobs);
    onDone([home, ...places], {
      ...settings,
      onboarded: true,
      workplaces,
      commuteTransports: workplaces[0]?.route ?? [],
      coldSensitivity: sens,
    });
  };

  return (
    <section className="card onboarding" aria-label="처음 설정">
      <ol className="steps" aria-label="진행 단계">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? 'step' : undefined} className={i < step ? 'done' : ''}>
            {s}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <>
          <h3 className="ob-title">집은 어느 동네예요?</h3>
          <p className="sub">출근길과 퇴근길 날씨를 이 동네 기준으로 가져와요. 동 이름까지만 저장해요.</p>
          <DongSearch
            id="ob-home"
            label="집 동네"
            autoFocus
            selected={splitRegion(home)}
            onSelect={(d) => setHome(placeFromDong('home', d))}
          />
        </>
      )}

      {step === 1 && (
        <>
          <h3 className="ob-title">어디서 일해요?</h3>
          <p className="sub">
            요일과 시간을 정해두면 그날 출근길·일터·점심·퇴근길을 알아서 짜요. 투잡이나 알바처럼 일하는 곳이 여럿이면 [+ 일터 추가]로 더 넣어주세요.
          </p>
          {!noWork && <WorkplacesEditor value={jobs} places={[]} onChange={setJobs} showProblems={tried} />}
          <label className="check-row">
            <input id="ob-nowork" type="checkbox" checked={noWork} onChange={(e) => setNoWork(e.target.checked)} />
            정해진 일터가 없어요 (나중에 설정에서 넣을 수 있어요)
          </label>
        </>
      )}

      {step === 2 && (
        <>
          <h3 className="ob-title">추위는 어떻게 타요?</h3>
          <p className="sub">"나에게 체감"의 시작값이에요. 기록이 쌓이면 기록을 더 믿어요. 건너뛰어도 괜찮아요.</p>
          <div className="chips" role="group" aria-label="추위·더위 타는 정도">
            {SENSITIVITY.map((s) => (
              <button key={s.value} type="button" className="chip" aria-pressed={sens === s.value} onClick={() => setSens(s.value)}>
                {s.label}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="row between ob-actions">
        {step > 0 ? (
          <button type="button" className="big-btn" onClick={() => setStep(step - 1)}>
            이전
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          className="big-btn primary"
          disabled={!canNext}
          onClick={() => (last ? finish() : next())}
        >
          {last ? '기록 시작하기' : '다음'}
        </button>
      </div>

      <p className="fineprint">{DONG_ATTRIBUTION}</p>
    </section>
  );
}
