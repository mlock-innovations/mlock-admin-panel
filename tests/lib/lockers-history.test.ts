import { describe, expect, it } from 'vitest';
import { pageCount, rangeLabel } from '@/features/lockers/lib/locker-history';

describe('pageCount', () => {
  it('rounds up and is never below 1', () => {
    expect(pageCount(0, 10)).toBe(1);
    expect(pageCount(10, 10)).toBe(1);
    expect(pageCount(11, 10)).toBe(2);
    expect(pageCount(25, 10)).toBe(3);
  });

  it('treats a page size of 0 as a single page', () => {
    expect(pageCount(50, 0)).toBe(1);
  });
});

describe('rangeLabel', () => {
  it('describes a full first page', () => {
    expect(rangeLabel(0, 10, 23)).toBe('1\u201310 of 23');
  });

  it('describes a partly filled last page', () => {
    expect(rangeLabel(2, 10, 23)).toBe('21\u201323 of 23');
  });

  it('says there are no bookings when the list is empty', () => {
    expect(rangeLabel(0, 10, 0)).toBe('No bookings');
  });
});
