import { describe, expect, it } from 'vitest';
import { buildStatusChips, changeDateRange, statusLabel } from '../../features/bookings/lib/booking-filters';

describe('statusLabel', () => {
  it('capitalises the first letter', () => {
    expect(statusLabel('active')).toBe('Active');
  });

  it('leaves an empty status empty', () => {
    expect(statusLabel('')).toBe('');
  });
});

describe('buildStatusChips', () => {
  it('starts with an All chip that has an empty value', () => {
    expect(buildStatusChips(['active'])[0]).toEqual({ value: '', label: 'All' });
  });

  it('adds one capitalised chip per status, in order', () => {
    expect(buildStatusChips(['pending', 'cancelled'])).toEqual([
      { value: '', label: 'All' },
      { value: 'pending', label: 'Pending' },
      { value: 'cancelled', label: 'Cancelled' },
    ]);
  });
});

describe('changeDateRange', () => {
  const empty = { fromDate: '', toDate: '' };

  it('sets the changed field and leaves the other alone', () => {
    expect(changeDateRange(empty, 'fromDate', '2026-10-01')).toEqual({ fromDate: '2026-10-01', toDate: '' });
  });

  it('clears a field', () => {
    expect(changeDateRange({ fromDate: '2026-10-01', toDate: '2026-10-05' }, 'toDate', '')).toEqual({
      fromDate: '2026-10-01',
      toDate: '',
    });
  });

  it('moves To forward when From is set after it', () => {
    expect(changeDateRange({ fromDate: '2026-10-01', toDate: '2026-10-05' }, 'fromDate', '2026-10-09')).toEqual({
      fromDate: '2026-10-09',
      toDate: '2026-10-09',
    });
  });

  it('moves From back when To is set before it', () => {
    expect(changeDateRange({ fromDate: '2026-10-05', toDate: '2026-10-09' }, 'toDate', '2026-10-02')).toEqual({
      fromDate: '2026-10-02',
      toDate: '2026-10-02',
    });
  });

  it('allows the same day for both dates', () => {
    expect(changeDateRange({ fromDate: '2026-10-05', toDate: '' }, 'toDate', '2026-10-05')).toEqual({
      fromDate: '2026-10-05',
      toDate: '2026-10-05',
    });
  });

  it('fixes the range when From is first chosen after an existing To', () => {
    expect(changeDateRange({ fromDate: '', toDate: '2026-10-05' }, 'fromDate', '2026-10-20')).toEqual({
      fromDate: '2026-10-20',
      toDate: '2026-10-20',
    });
  });
});
