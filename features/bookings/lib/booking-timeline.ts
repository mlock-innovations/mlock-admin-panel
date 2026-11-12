// Turns raw booking events into readable timeline entries. Pure functions, no React, no network.

export type TimelineTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

export type TimelineIcon =
  | 'locker'
  | 'payment'
  | 'confirmed'
  | 'door-open'
  | 'door-closed'
  | 'checkout'
  | 'cancelled'
  | 'expired'
  | 'charge'
  | 'admin'
  | 'other';

export interface EventDisplay {
  title: string;
  tone: TimelineTone;
  icon: TimelineIcon;
}

// The event names that exist in the bookings data today.
const KNOWN_EVENTS: Record<string, EventDisplay> = {
  locker_held: { title: 'Locker held', tone: 'neutral', icon: 'locker' },
  payment_succeeded: { title: 'Payment received', tone: 'success', icon: 'payment' },
  booking_confirmed: { title: 'Booking confirmed', tone: 'success', icon: 'confirmed' },
  door_opened: { title: 'Door opened', tone: 'info', icon: 'door-open' },
  door_closed: { title: 'Door closed', tone: 'neutral', icon: 'door-closed' },
  checkout_requested: { title: 'Checkout requested', tone: 'info', icon: 'checkout' },
  booking_checked_out: { title: 'Checked out', tone: 'success', icon: 'checkout' },
  booking_cancelled: { title: 'Booking cancelled', tone: 'danger', icon: 'cancelled' },
  booking_expired: { title: 'Booking expired', tone: 'neutral', icon: 'expired' },
  door_open_charge: { title: 'Door-open charge', tone: 'warning', icon: 'charge' },
  overtime_payment_succeeded: { title: 'Overtime paid', tone: 'success', icon: 'payment' },
  admin_force_unlock: { title: 'Locker force-unlocked by admin', tone: 'warning', icon: 'admin' },
};

/** "some_new_event" becomes "Some new event". */
export function humanizeEventType(eventType: string): string {
  const words = eventType.replace(/_+/g, ' ').trim();
  if (words === '') return 'Event';
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** How one event is shown. Unknown event names fall back to a readable version of the name. */
export function describeEvent(eventType: string): EventDisplay {
  return KNOWN_EVENTS[eventType] ?? { title: humanizeEventType(eventType), tone: 'neutral', icon: 'other' };
}

/** Oldest first. Returns a new list and keeps the original order for events with the same time. */
export function sortEventsByTime<T extends { created_at: string }>(events: readonly T[]): T[] {
  return events
    .map((event, index) => ({ event, index, time: new Date(event.created_at).getTime() }))
    .sort((a, b) => {
      const left = Number.isNaN(a.time) ? 0 : a.time;
      const right = Number.isNaN(b.time) ? 0 : b.time;
      return left - right || a.index - b.index;
    })
    .map((entry) => entry.event);
}

/** "pending → confirmed", or null when the status did not really change (or one side is missing). */
export function statusChangeLabel(from: string | null, to: string | null): string | null {
  if (!from || !to || from === to) return null;
  return `${from} \u2192 ${to}`;
}

/** A gap in words: "under 1 min", "5 min", "1h 5m", "2d 3h". Empty for a negative or invalid gap. */
export function formatElapsed(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '';
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return 'under 1 min';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const restMinutes = minutes % 60;
  if (hours < 24) return restMinutes > 0 ? `${hours}h ${restMinutes}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  const restHours = hours % 24;
  return restHours > 0 ? `${days}d ${restHours}h` : `${days}d`;
}

/** For each event in an ordered list, how long after the previous event it happened. The first has none. */
export function elapsedBetween(events: readonly { created_at: string }[]): (string | null)[] {
  return events.map((event, index) => {
    const previous = events[index - 1];
    if (!previous) return null;
    const label = formatElapsed(new Date(event.created_at).getTime() - new Date(previous.created_at).getTime());
    return label === '' ? null : label;
  });
}
