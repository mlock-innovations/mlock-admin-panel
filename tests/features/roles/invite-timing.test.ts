import { describe, expect, it } from 'vitest';
import { invitedByLabel, inviteTiming } from '@/features/roles/lib/invite-people';
import type { Invite, InviteStatus } from '@/features/roles/types/invite.types';

const NOW = new Date('2026-10-21T10:00:00Z');
const day = (iso: string) => iso.slice(0, 10);

function invite(status: InviteStatus, overrides: Partial<Invite> = {}): Invite {
  return {
    id: 'i1',
    email: 'zara@example.com',
    role_id: 'finance',
    role_name: 'Finance',
    invited_by_name: 'Asha Verma',
    expires_at: '2026-10-24T10:00:00Z',
    used_at: null,
    revoked_at: null,
    created_at: '2026-10-21T09:00:00Z',
    status,
    ...overrides,
  };
}

describe('inviteTiming', () => {
  it('shows the time left and the sent date for a waiting invitation', () => {
    expect(inviteTiming(invite('pending'), NOW, day)).toEqual({ main: 'Expires in 3 days', sub: 'Sent 2026-10-21' });
  });

  it('shows the accepted date', () => {
    const accepted = invite('accepted', { used_at: '2026-10-20T10:00:00Z' });
    expect(inviteTiming(accepted, NOW, day)).toEqual({ main: 'Accepted', sub: '2026-10-20' });
  });

  it('falls back to the sent date when the accepted time is missing', () => {
    expect(inviteTiming(invite('accepted'), NOW, day)).toEqual({ main: 'Accepted', sub: '2026-10-21' });
  });

  it('shows the revoked date', () => {
    const revoked = invite('revoked', { revoked_at: '2026-10-19T12:00:00Z' });
    expect(inviteTiming(revoked, NOW, day)).toEqual({ main: 'Revoked', sub: '2026-10-19' });
  });

  it('shows the date an expired invitation ran out', () => {
    const expired = invite('expired', { expires_at: '2026-10-13T09:00:00Z' });
    expect(inviteTiming(expired, NOW, day)).toEqual({ main: 'Expired', sub: '2026-10-13' });
  });
});

describe('invitedByLabel', () => {
  it('names the person who sent it', () => {
    expect(invitedByLabel(invite('pending'))).toBe('Invited by Asha Verma');
  });

  it('copes with a sender who is no longer an admin', () => {
    expect(invitedByLabel(invite('pending', { invited_by_name: null }))).toBe('Invited by a former admin');
  });
});
