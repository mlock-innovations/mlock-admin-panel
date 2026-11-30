import { describe, expect, it } from 'vitest';
import { requiresConfirmation, statusChangeOptions } from '../../features/stations/lib/station-status';

describe('statusChangeOptions', () => {
  it('lists every status except the current one', () => {
    expect(statusChangeOptions(['active', 'inactive', 'maintenance'], 'active')).toEqual(['inactive', 'maintenance']);
  });
  it('lists all of them when the current status is not in the list', () => {
    expect(statusChangeOptions(['active', 'inactive'], 'unknown')).toEqual(['active', 'inactive']);
  });
});

describe('requiresConfirmation', () => {
  it('asks only for decommissioned', () => {
    expect(requiresConfirmation('decommissioned')).toBe(true);
    expect(requiresConfirmation('inactive')).toBe(false);
    expect(requiresConfirmation('maintenance')).toBe(false);
  });
});
