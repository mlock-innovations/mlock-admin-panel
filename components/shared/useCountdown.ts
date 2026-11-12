'use client';

// ─── useCountdown ─────────────────────────────────────────────────────────
// Shared countdown logic for anything tied to a booking's scheduled window:
// locker cards, locker detail, booking detail, booking table rows.
// Pure state computation (computeCountdownState) is exported separately so
// it can be unit-tested or reused without the ticking hook.

import { useEffect, useState } from 'react';

export type CountdownPhase = 'none' | 'upcoming' | 'active' | 'overdue';

export interface CountdownState {
  phase: CountdownPhase;
  /** Full text, e.g. "23m left", "Overdue by 5m", "Starts in 10m". */
  label: string;
  /** Compact text for tight spaces, e.g. "23m", "5m", "10m". */
  shortLabel: string;
  /** 0-100, how much of the booking's scheduled duration has elapsed. Meaningful for 'active'/'overdue' only. */
  percentElapsed: number;
}

function formatDuration(ms: number): string {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function computeCountdownState(
  scheduledStart: string | null | undefined,
  scheduledEnd: string | null | undefined,
  now: Date = new Date(),
): CountdownState {
  if (!scheduledEnd) {
    return { phase: 'none', label: '', shortLabel: '', percentElapsed: 0 };
  }
  const endMs = new Date(scheduledEnd).getTime();
  const startMs = scheduledStart ? new Date(scheduledStart).getTime() : endMs;
  const nowMs = now.getTime();

  if (nowMs < startMs) {
    const d = formatDuration(startMs - nowMs);
    return { phase: 'upcoming', label: `Starts in ${d}`, shortLabel: d, percentElapsed: 0 };
  }
  if (nowMs < endMs) {
    const totalMs = Math.max(endMs - startMs, 1);
    const elapsedMs = nowMs - startMs;
    const d = formatDuration(endMs - nowMs);
    return { phase: 'active', label: `${d} left`, shortLabel: d, percentElapsed: Math.min(100, (elapsedMs / totalMs) * 100) };
  }
  const d = formatDuration(nowMs - endMs);
  return { phase: 'overdue', label: `Overdue by ${d}`, shortLabel: d, percentElapsed: 100 };
}

/** Ticks every 15s so the displayed countdown stays fresh without excessive re-renders. */
export function useCountdown(
  scheduledStart: string | null | undefined,
  scheduledEnd: string | null | undefined,
): CountdownState {
  const [state, setState] = useState<CountdownState>(() => computeCountdownState(scheduledStart, scheduledEnd));

  useEffect(() => {
    setState(computeCountdownState(scheduledStart, scheduledEnd));
    if (!scheduledEnd) return;
    const interval = setInterval(() => {
      setState(computeCountdownState(scheduledStart, scheduledEnd));
    }, 15000);
    return () => clearInterval(interval);
  }, [scheduledStart, scheduledEnd]);

  return state;
}
