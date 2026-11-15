import { describe, expect, it } from 'vitest';
import { describeEvent, humanizeEventType, sortEventsByTime } from '../../features/bookings/lib/booking-timeline';

const REAL_EVENT_NAMES = [
  'locker_held',
  'door_opened',
  'payment_succeeded',
  'booking_confirmed',
  'door_closed',
  'booking_checked_out',
  'checkout_requested',
  'booking_cancelled',
  'door_open_charge',
  'booking_expired',
  'overtime_payment_succeeded',
  'admin_force_unlock',
];

describe('describeEvent', () => {
  it('gives a known event a readable title, tone and icon', () => {
    expect(describeEvent('payment_succeeded')).toEqual({ title: 'Payment received', tone: 'success', icon: 'payment' });
  });

  it('knows every event name that exists in the data', () => {
    for (const name of REAL_EVENT_NAMES) {
      expect(describeEvent(name).icon).not.toBe('other');
    }
  });

  it('marks a cancellation as danger and an admin override as a warning', () => {
    expect(describeEvent('booking_cancelled').tone).toBe('danger');
    expect(describeEvent('admin_force_unlock').tone).toBe('warning');
  });

  it('falls back to a readable name for an event it does not know', () => {
    expect(describeEvent('some_new_event')).toEqual({ title: 'Some new event', tone: 'neutral', icon: 'other' });
  });
});

describe('humanizeEventType', () => {
  it('handles repeated underscores and an empty name', () => {
    expect(humanizeEventType('door__jam_detected')).toBe('Door jam detected');
    expect(humanizeEventType('')).toBe('Event');
  });
});

describe('sortEventsByTime', () => {
  const early = { id: 'a', created_at: '2026-10-05T10:00:00Z' };
  const late = { id: 'b', created_at: '2026-10-05T11:00:00Z' };

  it('puts the oldest event first', () => {
    expect(sortEventsByTime([late, early]).map((event) => event.id)).toEqual(['a', 'b']);
  });

  it('does not change the list it was given', () => {
    const input = [late, early];
    sortEventsByTime(input);
    expect(input.map((event) => event.id)).toEqual(['b', 'a']);
  });

  it('keeps the original order for events with the same time', () => {
    const first = { id: 'x', created_at: '2026-10-05T10:00:00Z' };
    const second = { id: 'y', created_at: '2026-10-05T10:00:00Z' };
    expect(sortEventsByTime([first, second]).map((event) => event.id)).toEqual(['x', 'y']);
  });
});
