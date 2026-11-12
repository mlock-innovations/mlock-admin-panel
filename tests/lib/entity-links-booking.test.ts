import { describe, expect, it } from 'vitest';
import { bookingDetailHref } from '@/utils/entity-links';

describe('bookingDetailHref', () => {
  it('links to the Bookings page with the booking open', () => {
    expect(bookingDetailHref('abc-123')).toBe('/bookings?open=abc-123');
  });

  it('encodes characters that would break the URL', () => {
    expect(bookingDetailHref('a b/c')).toBe('/bookings?open=a%20b%2Fc');
  });
});
