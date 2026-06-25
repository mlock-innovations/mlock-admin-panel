// ─── BookingTimeline ──────────────────────────────────────────────────────────
// Renders the chronological list of events for a single booking.
// Used inside BookingDetailPanel. Receives events as props — no data fetching.

'use client';

import { formatDate } from '@/utils/formatters';
import { COLORS } from '@/utils/constants';
import type { BookingEvent } from '../types/booking.types';

interface BookingTimelineProps {
  events: BookingEvent[];
}

export function BookingTimeline({ events }: BookingTimelineProps) {
  if (events.length === 0) return null;

  return (
    <div style={{ marginTop: '24px' }}>
      <div style={{
        fontSize: '11px',
        color: COLORS.textFaint,
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        marginBottom: '12px',
      }}>
        Timeline
      </div>

      <div>
        {events.map((ev, i) => (
          <div key={ev.id} style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>

            {/* Dot + connector line */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#333',
                border: `2px solid ${COLORS.textFaint}`,
                flexShrink: 0,
                marginTop: '3px',
              }} />
              {i < events.length - 1 && (
                <div style={{
                  width: '1px',
                  flex: 1,
                  background: COLORS.border,
                  marginTop: '4px',
                }} />
              )}
            </div>

            {/* Event content */}
            <div style={{ paddingBottom: '4px' }}>
              <div style={{ fontSize: '12px', color: '#ccc' }}>
                {ev.event_type.replace(/_/g, ' ')}
              </div>

              {ev.from_status && ev.to_status && (
                <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>
                  {ev.from_status} → {ev.to_status}
                </div>
              )}

              <div style={{ fontSize: '11px', color: '#444', marginTop: '2px' }}>
                {formatDate(ev.created_at)} · {ev.triggered_by}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
