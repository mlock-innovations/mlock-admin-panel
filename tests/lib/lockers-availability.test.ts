import { describe, expect, it } from 'vitest';
import { lockerAvailabilityNote } from '@/features/lockers/lib/locker-detail';

describe('lockerAvailabilityNote', () => {
  it('says nothing when a booking is current', () => {
    for (const status of ['available', 'occupied', 'reserved', 'maintenance', 'offline']) {
      expect(lockerAvailabilityNote(status, true), status).toBeNull();
    }
  });

  it('describes a free, a maintenance and an offline locker', () => {
    expect(lockerAvailabilityNote('available', false)).toEqual({ text: 'Free to book.', tone: 'success' });
    expect(lockerAvailabilityNote('maintenance', false)?.tone).toBe('warning');
    expect(lockerAvailabilityNote('offline', false)?.tone).toBe('danger');
  });

  it('flags an occupied locker with no booking as possibly stuck', () => {
    const note = lockerAvailabilityNote('occupied', false);
    expect(note?.tone).toBe('warning');
    expect(note?.text).toContain('stuck');
  });

  it('keeps reserved neutral, and shows an unknown status by name', () => {
    expect(lockerAvailabilityNote('reserved', false)?.tone).toBe('neutral');
    expect(lockerAvailabilityNote('something_new', false)).toEqual({ text: 'Something new', tone: 'neutral' });
  });
});
