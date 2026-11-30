import { describe, expect, it } from 'vitest';
import { BOOKING_STATUSES, BOOKING_STATUS_VISUAL } from '../../utils/constants';

// The statuses the bookings table in the database allows (its CHECK constraint).
const DATABASE_STATUSES = ['active', 'cancelled', 'completed', 'confirmed', 'disputed', 'expired', 'pending'];

describe('booking statuses', () => {
  it('covers every status the database allows', () => {
    expect([...BOOKING_STATUSES].sort()).toEqual(DATABASE_STATUSES);
  });

  it('gives every status a badge style', () => {
    for (const status of BOOKING_STATUSES) {
      expect(BOOKING_STATUS_VISUAL[status]).toBeDefined();
    }
  });
});
