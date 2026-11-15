import { clampPercent } from '@/lib/percent';
import { TONE_COLOR, type Tone } from './tone';

interface MeterBarProps {
  /** 0 to 100 */
  value: number;
  /** What the bar measures, read by screen readers, e.g. "Locker occupancy". */
  label: string;
  tone?: Tone;
  /** Pixels, or any CSS width such as '100%'. */
  width?: number | string;
}

export default function MeterBar({ value, label, tone = 'info', width = 60 }: MeterBarProps) {
  const percent = clampPercent(value);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      className="h-1 overflow-hidden rounded-full bg-border"
      style={{ width }}
    >
      <div className="h-full rounded-full" style={{ width: `${percent}%`, background: TONE_COLOR[tone] }} />
    </div>
  );
}
