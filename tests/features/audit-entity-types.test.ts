import { describe, expect, it } from 'vitest';
import { ENTITY_TYPES } from '@/features/audit/types/audit.types';

describe('audit entity type filter', () => {
  it('has no duplicate entries', () => {
    expect(new Set(ENTITY_TYPES).size).toBe(ENTITY_TYPES.length);
  });

  it.each(['admin_user', 'admin_invite', 'role'])('offers %s so sign-in, invite and role-change rows can be filtered', (type) => {
    expect(ENTITY_TYPES).toContain(type);
  });
});
