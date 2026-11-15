'use client';

// ─── CountdownRing ────────────────────────────────────────────────────────
// Small circular progress ring for tight spaces (locker cards). Shows
// remaining/overdue time as compact center text, ring fill tracks percent
// of the booking's scheduled duration elapsed. Colours come from the theme tones.

import { TONE_COLOR, TONE_TEXT, type Tone } from './tone';
import { useCountdown } from './useCountdown';

interface CountdownRingProps {
  scheduledStart: string | null | undefined;
  scheduledEnd: string | null | undefined;
  size?: number;
}

const PHASE_TONE: Record<string, Tone> = {
  upcoming: 'neutral',
  active: 'info',
  overdue: 'danger',
};

export function CountdownRing({ scheduledStart, scheduledEnd, size = 36 }: CountdownRingProps) {
  const { phase, label, shortLabel, percentElapsed } = useCountdown(scheduledStart, scheduledEnd);
  if (phase === 'none') return null;

  const tone = PHASE_TONE[phase] ?? 'neutral';
  const strokeWidth = 3;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - percentElapsed / 100);

  return (
    <div title={label} style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle className="stroke-border" cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={strokeWidth} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          style={{ stroke: TONE_COLOR[tone], transition: 'stroke-dashoffset 1s linear' }}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: size > 40 ? '10px' : '8px',
          fontWeight: 700,
          color: TONE_TEXT[tone],
          whiteSpace: 'nowrap',
        }}
      >
        {shortLabel}
      </div>
    </div>
  );
}
