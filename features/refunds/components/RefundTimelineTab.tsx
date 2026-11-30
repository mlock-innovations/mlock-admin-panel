'use client';

import { TONE_COLOR } from '@/components/shared/tone';
import { formatDate } from '@/utils/formatters';
import { buildRefundTimeline } from '../lib/refund-timeline';
import type { RefundDetail } from '../types/refund-detail.types';

interface RefundTimelineTabProps {
  detail: RefundDetail;
  now: Date;
}

// What happened to this refund, in order. Only what the database records is shown.
export function RefundTimelineTab({ detail, now }: RefundTimelineTabProps) {
  const events = buildRefundTimeline(detail, now);

  return (
    <ol aria-label="Refund timeline">
      {events.map((event, index) => (
        <li key={event.key} className="relative flex gap-3 pb-6 last:pb-0">
          {index < events.length - 1 ? <span aria-hidden="true" className="absolute top-5 bottom-0 left-[5px] w-px bg-border" /> : null}
          <span aria-hidden="true" className="relative mt-1.5 size-3 shrink-0 rounded-full" style={{ background: TONE_COLOR[event.tone] }} />
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">{event.title}</p>
            {event.detail ? <p className="mt-0.5 text-sm text-muted-foreground">{event.detail}</p> : null}
            <p className="mt-0.5 text-xs text-muted-foreground">{event.at ? formatDate(event.at) : 'Not confirmed yet'}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
