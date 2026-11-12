import MeterBar from '@/components/shared/MeterBar';
import { percentOf } from '@/lib/percent';
import { occupancyTone } from '../lib/station-display';
import type { Station } from '../types/station.types';

export function OccupancyCell({ station }: { station: Station }) {
  if (station.total_lockers === 0) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }
  const percent = percentOf(station.occupied_lockers, station.total_lockers);
  return (
    <div className="flex items-center gap-2">
      <MeterBar value={percent} tone={occupancyTone(percent)} label={`Locker occupancy for ${station.name}`} />
      <span className="text-xs tabular-nums text-muted-foreground">{percent}%</span>
    </div>
  );
}
