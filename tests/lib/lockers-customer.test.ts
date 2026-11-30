import { describe, expect, it } from 'vitest';
import { customerInitials } from '@/features/lockers/lib/locker-detail';

describe('customerInitials', () => {
  it('uses the first letters of the first and last name', () => {
    expect(customerInitials('Saif Ali')).toBe('SA');
    expect(customerInitials('  mary jane watson ')).toBe('MW');
  });

  it('uses one letter for a single name', () => {
    expect(customerInitials('saif')).toBe('S');
  });

  it('shows a question mark when there is no name', () => {
    expect(customerInitials(null)).toBe('?');
    expect(customerInitials(undefined)).toBe('?');
    expect(customerInitials('   ')).toBe('?');
  });
});
