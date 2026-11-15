// ─── Bookings summary cards ───────────────────────────────────────────────────
// Pure logic for the cards at the top of the Bookings page: turns the totals from
// the backend into the text, value and colour of each card. The screen
// component adds the icons. No React, no network, so it can be tested directly.

import type { Tone } from '../../../components/shared/tone';
import { percentOf } from '../../../lib/percent';

/** The totals returned by GET /admin-panel/bookings/summary. */
export interface BookingsSummary {
  total: number;
  createdToday: number;
  active: number;
  confirmed: number;
  completed: number;
  cancelled: number;
  expired: number;
  disputed: number;
}

export type BookingStatKey = 'total' | 'active' | 'completed' | 'closed' | 'disputed';

export interface BookingStat {
  key: BookingStatKey;
  label: string;
  value: string;
  caption: string;
  tone: Tone;
}

export function buildBookingStats(summary: BookingsSummary): BookingStat[] {
  const { total, createdToday, active, confirmed, completed, cancelled, expired, disputed } = summary;
  const closed = cancelled + expired;

  return [
    {
      key: 'total',
      label: 'Total bookings',
      value: String(total),
      caption: createdToday > 0 ? `${createdToday} created today` : 'None created today',
      tone: 'info',
    },
    {
      key: 'active',
      label: 'Active now',
      value: String(active),
      caption: confirmed > 0 ? `${confirmed} confirmed, waiting to start` : 'None waiting to start',
      tone: active > 0 ? 'success' : 'neutral',
    },
    {
      key: 'completed',
      label: 'Completed',
      value: String(completed),
      caption: `${percentOf(completed, total)}% of all bookings`,
      tone: 'success',
    },
    {
      key: 'closed',
      label: 'Cancelled or expired',
      value: String(closed),
      caption: `${percentOf(closed, total)}% of all bookings`,
      tone: 'neutral',
    },
    {
      key: 'disputed',
      label: 'Disputed',
      value: String(disputed),
      caption: disputed > 0 ? 'Needs your review' : 'None open',
      tone: disputed > 0 ? 'warning' : 'success',
    },
  ];
}
