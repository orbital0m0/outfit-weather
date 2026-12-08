import type { ColdSensitivity } from '../types';
import { SENSITIVITY } from '../lib/constants';
import {
  insideSentence,
  layeringTip,
  outdoorSentence,
  roomSentence,
  type InsideFeel,
  type OutdoorFeel,
  type RoomFeel,
} from '../lib/feel';

interface Props {
  outdoor: OutdoorFeel;
  inside: InsideFeel;
  room: RoomFeel;
  sensitivity?: ColdSensitivity;
  onSensitivity: (s: ColdSensitivity) => void;
  workLabel: string; // 일터 이름 (일터가 여럿이면 '일터')
}

const LEVEL: Record<OutdoorFeel['level'], string> = {
  none: '처음 답 기준',
  rough: '아직 대략적이에요',
  fair: '어느 정도 맞아요',
  good: '꽤 믿을 만해요',
};

// 환경별로 내가 어떻게 느끼는지: 밖 / 지하철·버스 안 / 사무실
export function FeelCard({ outdoor, inside, room, sensitivity, onSensitivity, workLabel }: Props) {
  const tip = layeringTip(inside, room, workLabel);
  const insideText = insideSentence(inside);
  const roomText = roomSentence(room);

  return (
    <section className="card feel-card" aria-label="내 체감">
      <div className="row between">
        <h3>내 체감</h3>
        <span className="sub">
          밖 기록 {outdoor.count}개, {LEVEL[outdoor.level]}
        </span>
      </div>

      {!sensitivity && (
        <div className="cat ask-where">
          <span className="label">처음 한 번만 알려주세요. 추위는 어떻게 타요?</span>
          <div className="chips">
            {SENSITIVITY.map((s) => (
              <button key={s.value} type="button" className="chip" onClick={() => onSensitivity(s.value)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <dl className="feel-rows">
        <div className="feel-row">
          <dt>밖</dt>
          <dd>{outdoorSentence(outdoor)}</dd>
        </div>
        <div className="feel-row">
          <dt>지하철·버스</dt>
          <dd>{insideText ?? '아직 기록이 없어요. 출퇴근길 카드에서 "안에서는 어땠어요?"를 골라주세요.'}</dd>
        </div>
        <div className="feel-row">
          <dt>{workLabel}</dt>
          <dd>{roomText ?? `아직 기록이 없어요. ${workLabel} 구간에서 체감을 골라주세요.`}</dd>
        </div>
      </dl>

      {tip && <p className="advice">{tip}</p>}
    </section>
  );
}
