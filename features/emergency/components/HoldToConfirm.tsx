'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { KILL_SWITCH_HOLD_SECONDS } from '@/utils/constants';
import { holdProgress, secondsLeft } from '../lib/emergency-list';

type HoldTone = 'danger' | 'success';

const TONE_CLASSES: Record<HoldTone, string> = {
  danger: 'border-[var(--c-danger-border)] bg-[var(--c-danger-bg)] text-[var(--c-danger-text)]',
  success: 'border-[var(--c-success-border)] bg-[var(--c-success-bg)] text-[var(--c-success)]',
};
const FILL_COLOR: Record<HoldTone, string> = { danger: 'var(--c-danger)', success: 'var(--c-success)' };
const TICK_MS = 50;

interface HoldToConfirmProps {
  label: string;
  holdingLabel: string;
  tone: HoldTone;
  onConfirmed: () => void;
  disabled?: boolean;
  className?: string;
}

// A button that only fires after being held down, so a stray click cannot trigger the kill switch.
// Works with mouse, touch and keyboard (hold Space or Enter). Letting go early cancels it.
export function HoldToConfirm({ label, holdingLabel, tone, onConfirmed, disabled = false, className }: HoldToConfirmProps) {
  const hintId = useId();
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAt = useRef(0);
  const confirmRef = useRef(onConfirmed);

  useEffect(() => {
    confirmRef.current = onConfirmed;
  }, [onConfirmed]);

  useEffect(() => {
    return () => {
      if (timer.current !== null) clearInterval(timer.current);
    };
  }, []);

  const stop = useCallback(() => {
    if (timer.current !== null) {
      clearInterval(timer.current);
      timer.current = null;
    }
    setHolding(false);
    setProgress(0);
  }, []);

  const start = useCallback(() => {
    if (disabled || timer.current !== null) return;
    startedAt.current = Date.now();
    setHolding(true);
    timer.current = setInterval(() => {
      const pct = holdProgress(Date.now() - startedAt.current, KILL_SWITCH_HOLD_SECONDS);
      setProgress(pct);
      if (pct >= 100) {
        stop();
        confirmRef.current();
      }
    }, TICK_MS);
  }, [disabled, stop]);

  const isHoldKey = (key: string): boolean => key === ' ' || key === 'Enter';

  return (
    <div className={className}>
      <button
        type="button"
        disabled={disabled}
        aria-describedby={hintId}
        onPointerDown={(event) => {
          if (event.button === 0) start();
        }}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onKeyDown={(event) => {
          if (!isHoldKey(event.key)) return;
          event.preventDefault();
          if (!event.repeat) start();
        }}
        onKeyUp={(event) => {
          if (isHoldKey(event.key)) stop();
        }}
        onBlur={stop}
        onContextMenu={(event) => event.preventDefault()}
        className={cn(
          'relative h-10 w-full touch-none select-none overflow-hidden rounded-lg border text-sm font-semibold outline-none',
          'focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
          TONE_CLASSES[tone],
        )}
      >
        <span aria-hidden="true" className="absolute inset-y-0 left-0 opacity-25" style={{ width: `${progress}%`, background: FILL_COLOR[tone] }} />
        <span className="relative">{holding ? `${holdingLabel} (${secondsLeft(progress, KILL_SWITCH_HOLD_SECONDS)}s)` : label}</span>
      </button>
      <p id={hintId} className="mt-1.5 text-center text-xs text-muted-foreground">
        Press and hold for {KILL_SWITCH_HOLD_SECONDS} seconds
      </p>
    </div>
  );
}
