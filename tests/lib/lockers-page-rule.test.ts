import { describe, expect, it } from 'vitest';
import { PAGE_RULES, ruleAllows } from '@/lib/page-access';

// The Lockers page loads its list station by station, so it needs the stations list as well as the lockers list.
function lockersRule() {
  const rule = PAGE_RULES.find((candidate) => candidate.path === '/lockers');
  if (!rule) throw new Error('There is no page rule for /lockers');
  return rule;
}

describe('the Lockers page', () => {
  it('opens for an admin who can view both lockers and stations', () => {
    expect(ruleAllows({ lockers: ['read'], stations: ['read'] }, lockersRule())).toBe(true);
  });

  it('stays closed for an admin who can view lockers but not stations, because it could not load anything', () => {
    expect(ruleAllows({ lockers: ['read'] }, lockersRule())).toBe(false);
  });

  it('stays closed for an admin who can view stations but not lockers', () => {
    expect(ruleAllows({ stations: ['read'] }, lockersRule())).toBe(false);
  });

  it('opens for an admin who may change stations and lockers, since changing includes viewing', () => {
    expect(ruleAllows({ lockers: ['read', 'write'], stations: ['read', 'write'] }, lockersRule())).toBe(true);
  });

  it('opens for a Super Admin', () => {
    expect(ruleAllows({ all: true }, lockersRule())).toBe(true);
  });
});
