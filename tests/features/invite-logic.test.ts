import { describe, expect, it } from 'vitest';
import {
  canResendInvite,
  canRevokeInvite,
  inviteStatusLabel,
  validateInviteForm,
} from '@/features/roles/lib/invite-logic';
import { validateNewAccount } from '@/lib/security/password-policy';

const ROLE = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e';

describe('invite status helpers', () => {
  it('labels every status', () => {
    expect(inviteStatusLabel('pending')).toBe('Pending');
    expect(inviteStatusLabel('accepted')).toBe('Accepted');
    expect(inviteStatusLabel('revoked')).toBe('Revoked');
    expect(inviteStatusLabel('expired')).toBe('Expired');
  });

  it('allows revoking only a pending invite', () => {
    expect(canRevokeInvite('pending')).toBe(true);
    expect(canRevokeInvite('accepted')).toBe(false);
    expect(canRevokeInvite('revoked')).toBe(false);
    expect(canRevokeInvite('expired')).toBe(false);
  });

  it('allows resending only a pending invite', () => {
    expect(canResendInvite('pending')).toBe(true);
    expect(canResendInvite('accepted')).toBe(false);
    expect(canResendInvite('revoked')).toBe(false);
    expect(canResendInvite('expired')).toBe(false);
  });
});

describe('validateInviteForm', () => {
  it('accepts a normal email with spaces around it and a role', () => {
    expect(validateInviteForm('  New.Person@MLock.in ', ROLE)).toBeNull();
  });

  it.each(['abc', 'a@b', 'a b@c.com'])('rejects the email %j', (email) => {
    expect(validateInviteForm(email, ROLE)).toBe('Enter a valid email address.');
  });

  it('asks for a role when none is chosen', () => {
    expect(validateInviteForm('a@b.com', '')).toBe('Choose a role for this person.');
  });
});

describe('validateNewAccount (matches the backend password rule)', () => {
  const ok = { name: 'New Person', password: 'a-long-password-1', confirm: 'a-long-password-1' };

  it('accepts a good name and password', () => {
    expect(validateNewAccount(ok)).toBeNull();
  });

  it('rejects an 11 character password', () => {
    const p = 'a'.repeat(11);
    expect(validateNewAccount({ ...ok, password: p, confirm: p })).toBe('Password must be at least 12 characters.');
  });

  it('accepts exactly 12 characters', () => {
    const p = 'a'.repeat(12);
    expect(validateNewAccount({ ...ok, password: p, confirm: p })).toBeNull();
  });

  it('rejects 73 plain characters (over 72 bytes)', () => {
    const p = 'a'.repeat(73);
    expect(validateNewAccount({ ...ok, password: p, confirm: p })).toContain('too long');
  });

  it('accepts emoji that total exactly 72 bytes', () => {
    const p = '😀'.repeat(18);
    expect(validateNewAccount({ ...ok, password: p, confirm: p })).toBeNull();
  });

  it('rejects emoji that total 76 bytes even though the character count looks small', () => {
    const p = '😀'.repeat(19);
    expect(validateNewAccount({ ...ok, password: p, confirm: p })).toContain('too long');
  });

  it('rejects two passwords that differ', () => {
    expect(validateNewAccount({ ...ok, confirm: 'a-long-password-2' })).toBe('The two passwords do not match.');
  });

  it('rejects an empty name', () => {
    expect(validateNewAccount({ ...ok, name: '' })).toBe('Enter your full name.');
  });

  it('rejects a name that is only spaces', () => {
    expect(validateNewAccount({ ...ok, name: '   ' })).toBe('Enter your full name.');
  });

  it('rejects a name longer than 255 characters', () => {
    expect(validateNewAccount({ ...ok, name: 'n'.repeat(256) })).toBe('Your name is too long.');
  });
});
