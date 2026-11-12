import { TONE_COLOR, type Tone } from '@/components/shared/tone';
import type { Station } from '../types/station.types';

function Count({ tone, value, label }: { tone: Tone; value: number; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: TONE_COLOR[tone] }} />
      <span className="tabular-nums">{value}</span> {label}
    </span>
  );
}

export function LockerBreakdown({ station }: { station: Station }) {
  if (station.total_lockers === 0) {
    return <span className="text-xs text-muted-foreground">No lockers</span>;
  }
  return (
    <div>
      <div className="text-foreground">{station.total_lockers} total</div>
      <div className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
        <Count tone="success" value={station.available_lockers} label="free" />
        <Count tone="info" value={station.occupied_lockers} label="in use" />
        {station.maintenance_lockers > 0 ? (
          <Count tone="warning" value={station.maintenance_lockers} label="maintenance" />
        ) : null}
      </div>
    </div>
  );
}
