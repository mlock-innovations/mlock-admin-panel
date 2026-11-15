import { describe, expect, it } from 'vitest';
import {
  MIN_DELETE_REASON_LENGTH,
  canConfirmDelete,
  cleanReason,
  isReasonValid,
  nameMatches,
} from '../../features/stations/lib/station-delete';

describe('isReasonValid', () => {
  it('rejects an empty or whitespace-only reason', () => {
    expect(isReasonValid('')).toBe(false);
    expect(isReasonValid('     ')).toBe(false);
  });

  it('rejects a reason that is too short once spaces are trimmed', () => {
    expect(isReasonValid('  ab  ')).toBe(false);
  });

  it('accepts a reason of the minimum length', () => {
    expect(MIN_DELETE_REASON_LENGTH).toBe(3);
    expect(isReasonValid('dup')).toBe(true);
  });
});

describe('nameMatches', () => {
  it('matches the exact station name', () => {
    expect(nameMatches('Indore Central', 'Indore Central')).toBe(true);
  });

  it('ignores spaces around either name', () => {
    expect(nameMatches('  Indore Central ', 'Indore Central  ')).toBe(true);
  });

  it('is case sensitive', () => {
    expect(nameMatches('indore central', 'Indore Central')).toBe(false);
  });

  it('rejects a partial name', () => {
    expect(nameMatches('Indore', 'Indore Central')).toBe(false);
  });

  it('never matches when the station name is empty', () => {
    expect(nameMatches('', '')).toBe(false);
    expect(nameMatches('   ', '   ')).toBe(false);
  });
});

describe('canConfirmDelete', () => {
  it('is true only when the name and the reason are both right', () => {
    expect(canConfirmDelete({ typedName: 'ST01', stationName: 'ST01', reason: 'Test station' })).toBe(true);
  });

  it('is false when the name is wrong', () => {
    expect(canConfirmDelete({ typedName: 'ST02', stationName: 'ST01', reason: 'Test station' })).toBe(false);
  });

  it('is false when the reason is too short', () => {
    expect(canConfirmDelete({ typedName: 'ST01', stationName: 'ST01', reason: 'no' })).toBe(false);
  });
});

describe('cleanReason', () => {
  it('trims spaces from both ends', () => {
    expect(cleanReason('  Closed for good  ')).toBe('Closed for good');
  });
});
