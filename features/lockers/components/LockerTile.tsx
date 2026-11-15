'use client';

import { CountdownRing } from '@/components/shared/CountdownRing';
import ToneTag from '@/components/shared/ToneTag';
import { TONE_COLOR, TONE_TEXT } from '@/components/shared/tone';
import { cn } from '@/lib/utils';
import { capitalise, doorLabel, doorTone, lockerStatusTone, positionLabel, sizeLabel } from '../lib/locker-display';
import type { Locker } from '../types/locker.types';

interface LockerTileProps {
  locker: Locker;
  selected: boolean;
  onSelect: () => void;
}

// One locker in the grid: its number, status, size, position and door, with a
// countdown ring while a booking is running. Clicking it opens the detail view.
export function LockerTile({ locker, selected, onSelect }: LockerTileProps) {
  const tone = lockerStatusTone(locker.status);
  const door = doorTone(locker.door_status);
  const hasPosition = locker.row_position != null && locker.column_position != null;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`Locker ${locker.locker_number}, ${locker.status}`}
      className={cn(
        'flex flex-col gap-2 rounded-xl border border-t-[3px] bg-card p-3.5 text-left transition-colors',
        'hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        selected ? 'border-primary bg-accent' : 'border-border',
      )}
      style={{ borderTopColor: TONE_COLOR[tone] }}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-base font-semibold text-foreground">{locker.locker_number}</span>
        <CountdownRing scheduledStart={locker.active_booking_scheduled_start} scheduledEnd={locker.active_booking_scheduled_end} size={28} />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <ToneTag tone={tone}>{capitalise(locker.status)}</ToneTag>
        {locker.size ? <span className="text-xs text-muted-foreground">{sizeLabel(locker.size)}</span> : null}
      </div>
      {hasPosition ? <div className="text-xs text-muted-foreground">{positionLabel(locker.row_position, locker.column_position)}</div> : null}
      <div className="flex items-center gap-1.5 text-xs" style={{ color: TONE_TEXT[door] }}>
        <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: TONE_COLOR[door] }} />
        Door: {doorLabel(locker.door_status)}
      </div>
    </button>
  );
}
