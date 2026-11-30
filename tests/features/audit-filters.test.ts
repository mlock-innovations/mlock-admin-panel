import { describe, expect, it } from 'vitest';
import { AUDIT_ENTITY_OPTIONS } from '@/features/audit/lib/audit-display';
import { AUDIT_GROUPS, AUDIT_GROUP_OPTIONS, AUDIT_RANGE_OPTIONS, rangeStart, typesForGroup } from '@/features/audit/lib/audit-filters';

describe('record groups', () => {
  it('puts every record type in exactly one group, so no chip hides a type', () => {
    const all = AUDIT_GROUPS.flatMap((group) => [...group.types]);
    expect(new Set(all).size).toBe(all.length);
    for (const option of AUDIT_ENTITY_OPTIONS) expect(all).toContain(option.value);
  });

  it('has unique chip values and starts with "All records"', () => {
    const values = AUDIT_GROUP_OPTIONS.map((option) => option.value);
    expect(new Set(values).size).toBe(values.length);
    expect(AUDIT_GROUP_OPTIONS[0]).toEqual({ value: '', label: 'All records' });
  });

  it('gives the record types of a group, and nothing for All or an unknown group', () => {
    expect(typesForGroup('money')).toContain('refund');
    expect(typesForGroup('money')).toContain('wallet');
    expect(typesForGroup('')).toEqual([]);
    expect(typesForGroup('nonsense')).toEqual([]);
  });
});

describe('date ranges', () => {
  const now = new Date(2026, 9, 25, 13, 30, 0);

  it('offers Any time first', () => {
    expect(AUDIT_RANGE_OPTIONS[0]).toEqual({ value: '', label: 'Any time' });
  });

  it('starts "today" at midnight of the same day', () => {
    expect(rangeStart('today', now)?.getTime()).toBe(new Date(2026, 9, 25).getTime());
  });

  it('counts 7 and 30 days back from now', () => {
    expect(rangeStart('7d', now)?.getTime()).toBe(now.getTime() - 7 * 86_400_000);
    expect(rangeStart('30d', now)?.getTime()).toBe(now.getTime() - 30 * 86_400_000);
  });

  it('has no start for Any time or an unknown range', () => {
    expect(rangeStart('', now)).toBeNull();
    expect(rangeStart('nonsense', now)).toBeNull();
  });
});
