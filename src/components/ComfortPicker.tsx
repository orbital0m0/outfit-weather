import type { Comfort } from '../types';
import { COMFORT } from '../lib/constants';
import { TOSS } from '../lib/flavor';
import { FaceSticker } from './Sticker';

interface Props {
  value?: Comfort;
  onChange: (v: Comfort) => void;
}

export function ComfortPicker({ value, onChange }: Props) {
  return (
    <div className="comfort" role="group" aria-label="체감">
      {COMFORT.map((c) => (
        <button
          key={c.value}
          type="button"
          className={`${c.tone}${Math.abs(c.value) === 2 ? ' strong' : ''}`}
          aria-pressed={value === c.value}
          onClick={() => onChange(c.value)}
        >
          {TOSS ? <FaceSticker value={c.value} size={32} /> : <i className="dot" aria-hidden="true" />}
          <span>{c.label}</span>
        </button>
      ))}
    </div>
  );
}
