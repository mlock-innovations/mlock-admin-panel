import { describe, expect, it } from 'vitest';
import {
  filterInvites,
  inviteActionVerdicts,
  inviteExpiryLabel,
  inviteFilterCounts,
  inviteProblem,
  normalizeEmail,
  sortInvites,
} from '@/features/roles/lib/invite-people';
import type { Invite, InviteStatus } from '@/features/roles/types/invite.types';
import type { Role } from '@/features/roles/types/role.types';

function role(id: string, name: string, permissions: Role['permissions'], isSystem = false): Role {
  return { id, name, description: null, permissions, is_system: isSystem, created_at: '2026-10-01T00:00:00Z' };
}

const SUPER = role('super', 'Super Admin', { all: true }, true);
const LIMITED = role('limited', 'Limited viewer', { bookings: ['read'] });
const FINANCE = role('finance', 'Finance', { payments: ['read', 'write'] });
const ROLES: Role[] = [SUPER, LIMITED, FINANCE];

const SUPER_ACTOR = { all: true };
const FINANCE_ACTOR = { payments: ['read', 'write'] };
const LIMITED_ACTOR = { bookings: ['read'] };

const NOW = new Date('2026-10-21T10:00:00Z');
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function after(ms: number): string {
  return new Date(NOW.getTime() + ms).toISOString();
}

function invite(id: string, email: string, roleId: string, status: InviteStatus, overrides: Partial<Invite> = {}): Invite {
  return {
    id,
    email,
    role_id: roleId,
    role_name: ROLES.find((r) => r.id === roleId)?.name ?? null,
    invited_by_name: 'Asha Verma',
    expires_at: after(3 * DAY),
    used_at: null,
    revoked_at: null,
    created_at: '2026-10-21T09:00:00Z',
    status,
    ...overrides,
  };
}

const I1 = invite('i1', 'zara@example.com', 'finance', 'pending');
const I2 = invite('i2', 'amit@example.com', 'limited', 'accepted', { invited_by_name: null, used_at: '2026-10-20T10:00:00Z', created_at: '2026-10-20T09:00:00Z' });
const I3 = invite('i3', 'meera@example.com', 'finance', 'revoked', { revoked_at: '2026-10-19T12:00:00Z', created_at: '2026-10-19T09:00:00Z' });
const I4 = invite('i4', 'bilal@example.com', 'limited', 'expired', { expires_at: '2026-10-13T09:00:00Z', created_at: '2026-10-10T09:00:00Z' });
const I5 = invite('i5', 'root@example.com', 'super', 'pending', { invited_by_name: 'Priya Nair', created_at: '2026-10-21T09:30:00Z' });
const INVITES: Invite[] = [I1, I2, I3, I4, I5];

const ids = (list: Invite[]) => list.map((i) => i.id);

describe('normalizeEmail', () => {
  it('trims and lower-cases', () => {
    expect(normalizeEmail('  Zara@Example.COM ')).toBe('zara@example.com');
  });
});

describe('inviteFilterCounts', () => {
  it('counts each status', () => {
    expect(inviteFilterCounts(INVITES)).toEqual({ all: 5, pending: 2, accepted: 1, revoked: 1, expired: 1 });
  });

  it('is all zero for no invitations', () => {
    expect(inviteFilterCounts([])).toEqual({ all: 0, pending: 0, accepted: 0, revoked: 0, expired: 0 });
  });
});

describe('filterInvites', () => {
  it('returns everything for All with no search', () => {
    expect(ids(filterInvites(INVITES, 'all', ''))).toEqual(['i1', 'i2', 'i3', 'i4', 'i5']);
  });

  it('filters by status', () => {
    expect(ids(filterInvites(INVITES, 'pending', ''))).toEqual(['i1', 'i5']);
    expect(ids(filterInvites(INVITES, 'accepted', ''))).toEqual(['i2']);
    expect(ids(filterInvites(INVITES, 'revoked', ''))).toEqual(['i3']);
    expect(ids(filterInvites(INVITES, 'expired', ''))).toEqual(['i4']);
  });

  it('searches the email without caring about case', () => {
    expect(ids(filterInvites(INVITES, 'all', 'ZARA'))).toEqual(['i1']);
  });

  it('searches the role name', () => {
    expect(ids(filterInvites(INVITES, 'all', 'finance'))).toEqual(['i1', 'i3']);
  });

  it('searches the person who invited, and copes with a missing inviter', () => {
    expect(ids(filterInvites(INVITES, 'all', 'priya'))).toEqual(['i5']);
  });

  it('treats a blank search as no search', () => {
    expect(ids(filterInvites(INVITES, 'all', '   '))).toEqual(['i1', 'i2', 'i3', 'i4', 'i5']);
  });

  it('combines a status with a search', () => {
    expect(ids(filterInvites(INVITES, 'pending', 'finance'))).toEqual(['i1']);
  });
});

describe('sortInvites', () => {
  it('puts the newest invitation first', () => {
    expect(ids(sortInvites(INVITES))).toEqual(['i5', 'i1', 'i2', 'i3', 'i4']);
  });

  it('does not change the list it was given', () => {
    const copy = [...INVITES];
    sortInvites(INVITES);
    expect(INVITES).toEqual(copy);
  });
});

describe('inviteExpiryLabel', () => {
  it('counts whole days', () => {
    expect(inviteExpiryLabel(after(3 * DAY), NOW)).toBe('Expires in 3 days');
    expect(inviteExpiryLabel(after(DAY), NOW)).toBe('Expires in 1 day');
    expect(inviteExpiryLabel(after(71 * HOUR), NOW)).toBe('Expires in 2 days');
  });

  it('counts whole hours below a day', () => {
    expect(inviteExpiryLabel(after(5 * HOUR), NOW)).toBe('Expires in 5 hours');
    expect(inviteExpiryLabel(after(HOUR), NOW)).toBe('Expires in 1 hour');
    expect(inviteExpiryLabel(after(23 * HOUR + 59 * MINUTE), NOW)).toBe('Expires in 23 hours');
  });

  it('counts whole minutes below an hour', () => {
    expect(inviteExpiryLabel(after(20 * MINUTE), NOW)).toBe('Expires in 20 minutes');
    expect(inviteExpiryLabel(after(MINUTE), NOW)).toBe('Expires in 1 minute');
  });

  it('says under a minute for the last seconds', () => {
    expect(inviteExpiryLabel(after(30_000), NOW)).toBe('Expires in under a minute');
  });

  it('says Expired once the time has passed', () => {
    expect(inviteExpiryLabel(after(-HOUR), NOW)).toBe('Expired');
    expect(inviteExpiryLabel(after(0), NOW)).toBe('Expired');
  });

  it('says Unknown for a date it cannot read', () => {
    expect(inviteExpiryLabel('not a date', NOW)).toBe('Unknown');
  });
});

describe('inviteActionVerdicts', () => {
  const ROLE_REASON = 'This role has more access than you, so you cannot manage this invitation.';

  it('lets a full-access admin resend and revoke a pending invitation', () => {
    expect(inviteActionVerdicts(SUPER_ACTOR, I1, ROLES)).toEqual({ resend: { allowed: true }, revoke: { allowed: true } });
  });

  it('allows both actions on an expired invitation, as the backend does', () => {
    expect(inviteActionVerdicts(SUPER_ACTOR, I4, ROLES)).toEqual({ resend: { allowed: true }, revoke: { allowed: true } });
    expect(inviteActionVerdicts(LIMITED_ACTOR, I4, ROLES)).toEqual({ resend: { allowed: true }, revoke: { allowed: true } });
  });

  it('blocks both when the role has more access than the admin', () => {
    expect(inviteActionVerdicts(FINANCE_ACTOR, I5, ROLES)).toEqual({
      resend: { allowed: false, reason: ROLE_REASON },
      revoke: { allowed: false, reason: ROLE_REASON },
    });
  });

  it('blocks both when the role holds access the admin does not have', () => {
    expect(inviteActionVerdicts(LIMITED_ACTOR, I1, ROLES)).toEqual({
      resend: { allowed: false, reason: ROLE_REASON },
      revoke: { allowed: false, reason: ROLE_REASON },
    });
  });

  it('blocks both on an accepted invitation', () => {
    const reason = 'This invitation was already accepted.';
    expect(inviteActionVerdicts(SUPER_ACTOR, I2, ROLES)).toEqual({
      resend: { allowed: false, reason },
      revoke: { allowed: false, reason },
    });
  });

  it('explains a revoked invitation separately for each action', () => {
    expect(inviteActionVerdicts(SUPER_ACTOR, I3, ROLES)).toEqual({
      resend: { allowed: false, reason: 'This invitation was revoked. Send a new one instead.' },
      revoke: { allowed: false, reason: 'This invitation is already revoked.' },
    });
  });

  it('blocks both when the role cannot be found', () => {
    const lost = invite('x', 'x@example.com', 'ghost', 'pending');
    const reason = "This invitation's role could not be checked.";
    expect(inviteActionVerdicts(SUPER_ACTOR, lost, ROLES)).toEqual({
      resend: { allowed: false, reason },
      revoke: { allowed: false, reason },
    });
  });

  it('reports the invitation status before the role problem', () => {
    const used = invite('x', 'x@example.com', 'super', 'accepted');
    const reason = 'This invitation was already accepted.';
    expect(inviteActionVerdicts(FINANCE_ACTOR, used, ROLES)).toEqual({
      resend: { allowed: false, reason },
      revoke: { allowed: false, reason },
    });
  });
});

describe('inviteProblem', () => {
  const ADMINS = [{ email: 'Existing@Example.com' }];

  it('rejects an email that is not valid', () => {
    expect(inviteProblem('nope', 'finance', INVITES, ADMINS)).toBe('Enter a valid email address.');
  });

  it('asks for a role', () => {
    expect(inviteProblem('new@example.com', '', INVITES, ADMINS)).toBe('Choose a role for this person.');
  });

  it('rejects an email that already belongs to an admin, ignoring case and spaces', () => {
    expect(inviteProblem('  existing@example.com ', 'finance', INVITES, ADMINS)).toBe('That email already belongs to an admin.');
  });

  it('rejects an email with a waiting invitation', () => {
    expect(inviteProblem('ZARA@example.com', 'finance', INVITES, ADMINS)).toBe(
      'An invitation is already waiting for this email. Open it to resend or revoke it.',
    );
  });

  it('rejects an email with an expired invitation and points to sending it again', () => {
    expect(inviteProblem('bilal@example.com', 'finance', INVITES, ADMINS)).toBe(
      'An earlier invitation to this email has expired. Open it and send it again.',
    );
  });

  it('allows an email whose earlier invitation was accepted or revoked and has no admin', () => {
    expect(inviteProblem('amit@example.com', 'finance', INVITES, ADMINS)).toBeNull();
    expect(inviteProblem('meera@example.com', 'finance', INVITES, ADMINS)).toBeNull();
  });

  it('allows a new email with a role', () => {
    expect(inviteProblem('new@example.com', 'finance', INVITES, ADMINS)).toBeNull();
  });
});
