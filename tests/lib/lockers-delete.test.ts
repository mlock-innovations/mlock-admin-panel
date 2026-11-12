import { describe, expect, it } from 'vitest';
import { canConfirmLockerDelete } from '@/features/lockers/lib/locker-detail';

describe('canConfirmLockerDelete', () => {
  it('is true when the locker number is typed back, ignoring spaces around it', () => {
    expect(canConfirmLockerDelete('L02', 'L02')).toBe(true);
    expect(canConfirmLockerDelete('  L02 ', 'L02')).toBe(true);
  });

  it('is false for different text, including a different case', () => {
    expect(canConfirmLockerDelete('', 'L02')).toBe(false);
    expect(canConfirmLockerDelete('L03', 'L02')).toBe(false);
    expect(canConfirmLockerDelete('l02', 'L02')).toBe(false);
  });

  it('is never true when the locker has no number', () => {
    expect(canConfirmLockerDelete('', '')).toBe(false);
    expect(canConfirmLockerDelete('  ', '  ')).toBe(false);
  });
});
