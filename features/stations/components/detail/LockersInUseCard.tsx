import MeterBar from '@/components/shared/MeterBar';
import ToneTag from '@/components/shared/ToneTag';
import { summarizeLockers } from '../../lib/locker-summary';
import type { Station } from '../../types/station.types';

// The big number card at the top of the station detail: how full the station is.
export function LockersInUseCard({ station }: { station: Station }) {
  const summary = summarizeLockers(station);
  return (
    <section aria-label="Locker usage" className="rounded-2xl border border-border bg-card p-4 shadow-xs">
      <p className="text-xs text-muted-foreground">Lockers in use</p>
      <p className="mt-1 text-4xl font-semibold tracking-tight text-foreground">
        {summary.occupied}
        <span className="text-lg font-medium text-muted-foreground"> / {summary.total}</span>
      </p>
      <div className="mt-3">
        <MeterBar value={summary.percent} label="Locker occupancy" tone={summary.tone} width="100%" />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {summary.total === 0 ? 'No lockers added yet' : `${summary.percent}% occupied`}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <ToneTag tone="success">{summary.available} free</ToneTag>
        <ToneTag tone="info">{summary.occupied} in use</ToneTag>
        <ToneTag tone="warning">{summary.maintenance} maintenance</ToneTag>
      </div>
    </section>
  );
}
