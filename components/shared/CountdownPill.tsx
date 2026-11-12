'use client';

// ─── CountdownPill ────────────────────────────────────────────────────────
// Text-pill countdown for rows/panels (bookings table, booking detail,
// locker detail). Same underlying state as CountdownRing, different shape -
// a ring reads poorly in a dense table row. Colours come from the theme tones.

import ToneTag from './ToneTag';
import type { Tone } from './tone';
import { useCountdown } from './useCountdown';

interface CountdownPillProps {
  scheduledStart: string | null | undefined;
  scheduledEnd: string | null | undefined;
}

const PHASE_TONE: Record<string, Tone> = {
  upcoming: 'neutral',
  active: 'info',
  overdue: 'danger',
};

export function CountdownPill({ scheduledStart, scheduledEnd }: CountdownPillProps) {
  const { phase, label } = useCountdown(scheduledStart, scheduledEnd);
  if (phase === 'none') return <span className="text-xs text-muted-foreground">{'\u2014'}</span>;

  return (
    <span className="whitespace-nowrap">
      <ToneTag tone={PHASE_TONE[phase] ?? 'neutral'}>{label}</ToneTag>
    </span>
  );
}
