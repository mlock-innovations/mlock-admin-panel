import MeterBar from '@/components/shared/MeterBar';
import SectionCard from '@/components/shared/SectionCard';
import ToneTag from '@/components/shared/ToneTag';
import type { Tone } from '@/components/shared/tone';
import { SELF_TIMED_SCREENS, formatDuration, timelineRows, type IdleTimes, type TimelineRowId } from '../lib/kiosk-timeline';

const ROW_TONE: Record<TimelineRowId, Tone> = { home: 'info', quiet: 'success', help: 'neutral' };

export function IdleTimeline({ times }: { times: IdleTimes }) {
  const rows = timelineRows(times);
  return (
    <SectionCard title="When the idle screen starts">
      <p className="mb-4 text-xs text-muted-foreground">Counted from the last touch. Any touch starts the wait again.</p>
      <ul className="space-y-4">
        {rows.map((row) => (
          <li key={row.id}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="text-sm text-foreground">{row.label}</span>
              <span className="text-sm font-semibold tabular-nums text-foreground">{formatDuration(row.seconds)}</span>
            </div>
            <MeterBar value={row.widthPercent} label={`${row.label}: ${formatDuration(row.seconds)}`} tone={ROW_TONE[row.id]} width="100%" />
          </li>
        ))}
      </ul>
      <div className="mt-5 border-t border-border pt-4">
        <p className="mb-2 text-xs text-muted-foreground">These screens end themselves with their own countdown, so the idle time never applies to them:</p>
        <div className="flex flex-wrap gap-2">
          {SELF_TIMED_SCREENS.map((screen) => (
            <ToneTag key={screen} tone="neutral">
              {screen}
            </ToneTag>
          ))}
        </div>
      </div>
    </SectionCard>
  );
}
