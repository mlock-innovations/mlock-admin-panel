import { describe, expect, it } from 'vitest';
import { deleteVerdict } from '@/features/roles/lib/role-delete';

const EDITABLE = { allowed: true } as const;
const TOO_HIGH = { allowed: false, reason: 'This role has more access than you, so you cannot change it.' } as const;

describe('deleteVerdict', () => {
  it('never allows deleting a system role, even with no admins', () => {
    expect(deleteVerdict({ is_system: true }, 0, EDITABLE)).toEqual({ allowed: false, reason: 'System roles cannot be deleted.' });
  });

  it('puts the system rule first, even when admins still use the role', () => {
    expect(deleteVerdict({ is_system: true }, 2, TOO_HIGH)).toEqual({ allowed: false, reason: 'System roles cannot be deleted.' });
  });

  it('passes on the reason when the role is above the admin\'s own level', () => {
    expect(deleteVerdict({ is_system: false }, 0, TOO_HIGH)).toEqual(TOO_HIGH);
  });

  it('refuses while one admin still has the role, in the singular', () => {
    expect(deleteVerdict({ is_system: false }, 1, EDITABLE)).toEqual({
      allowed: false,
      reason: '1 admin still has this role. Give them another role first.',
    });
  });

  it('refuses while several admins still have the role, with the count', () => {
    expect(deleteVerdict({ is_system: false }, 3, EDITABLE)).toEqual({
      allowed: false,
      reason: '3 admins still have this role. Give them another role first.',
    });
  });

  it('allows deleting a custom role nobody uses', () => {
    expect(deleteVerdict({ is_system: false }, 0, EDITABLE)).toEqual({ allowed: true });
  });
});
