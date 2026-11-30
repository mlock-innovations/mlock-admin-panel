import type { Invite, InviteStatus } from '../types/invite.types';
import type { Role } from '../types/role.types';
import { permissionsWithin, type Verdict } from './ceiling';
import { validateInviteForm } from './invite-logic';

export type InviteFilter = 'all' | InviteStatus;
export type InviteFilterCounts = Record<InviteFilter, number>;

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function inviteFilterCounts(invites: readonly Invite[]): InviteFilterCounts {
  const counts: InviteFilterCounts = { all: invites.length, pending: 0, accepted: 0, revoked: 0, expired: 0 };
  for (const invite of invites) {
    if (invite.status in counts) counts[invite.status] += 1;
  }
  return counts;
}

/** Keeps invitations that match the chosen status and the search words (email, role name or who invited). */
export function filterInvites(invites: readonly Invite[], filter: InviteFilter, query: string): Invite[] {
  const needle = query.trim().toLowerCase();
  return invites.filter((invite) => {
    if (filter !== 'all' && invite.status !== filter) return false;
    if (!needle) return true;
    return [invite.email, invite.role_name, invite.invited_by_name].some((value) => (value ?? '').toLowerCase().includes(needle));
  });
}

function timeOf(iso: string): number {
  const time = Date.parse(iso);
  return Number.isNaN(time) ? Number.NEGATIVE_INFINITY : time;
}

/** Newest first. Returns a new list. */
export function sortInvites(invites: readonly Invite[]): Invite[] {
  return [...invites].sort((a, b) => timeOf(b.created_at) - timeOf(a.created_at));
}

function plural(count: number, unit: string): string {
  return `${count} ${unit}${count === 1 ? '' : 's'}`;
}

/** How long a waiting invitation has left, rounded down: "Expires in 3 days". */
export function inviteExpiryLabel(expiresAt: string, now: Date): string {
  const end = Date.parse(expiresAt);
  if (Number.isNaN(end)) return 'Unknown';
  const left = end - now.getTime();
  if (left <= 0) return 'Expired';
  if (left < MINUTE) return 'Expires in under a minute';
  if (left < HOUR) return `Expires in ${plural(Math.floor(left / MINUTE), 'minute')}`;
  if (left < DAY) return `Expires in ${plural(Math.floor(left / HOUR), 'hour')}`;
  return `Expires in ${plural(Math.floor(left / DAY), 'day')}`;
}

export interface InviteVerdicts {
  resend: Verdict;
  revoke: Verdict;
}

/**
 * Whether the signed-in admin may resend or revoke an invitation, and if not, why.
 * Mirrors the backend: used or revoked invitations are closed, and the role must not hold more access than the actor.
 * Pending and expired invitations are both open to either action.
 */
export function inviteActionVerdicts(actor: Record<string, unknown>, invite: Invite, roles: readonly Role[]): InviteVerdicts {
  if (invite.status === 'accepted') {
    const closed: Verdict = { allowed: false, reason: 'This invitation was already accepted.' };
    return { resend: closed, revoke: closed };
  }
  if (invite.status === 'revoked') {
    return {
      resend: { allowed: false, reason: 'This invitation was revoked. Send a new one instead.' },
      revoke: { allowed: false, reason: 'This invitation is already revoked.' },
    };
  }

  const target = roles.find((role) => role.id === invite.role_id);
  if (!target) {
    const unknown: Verdict = { allowed: false, reason: "This invitation's role could not be checked." };
    return { resend: unknown, revoke: unknown };
  }
  if (!permissionsWithin(target.permissions, actor)) {
    const tooHigh: Verdict = { allowed: false, reason: 'This role has more access than you, so you cannot manage this invitation.' };
    return { resend: tooHigh, revoke: tooHigh };
  }
  return { resend: { allowed: true }, revoke: { allowed: true } };
}

/** The sentence to show before an invitation is sent, or null when the form is fine. The backend still has the last word. */
export function inviteProblem(
  email: string,
  roleId: string,
  invites: readonly Pick<Invite, 'email' | 'status'>[],
  admins: readonly { email: string }[],
): string | null {
  const basic = validateInviteForm(email, roleId);
  if (basic) return basic;

  const wanted = normalizeEmail(email);
  if (admins.some((admin) => normalizeEmail(admin.email) === wanted)) {
    return 'That email already belongs to an admin.';
  }
  const earlier = invites.filter((invite) => normalizeEmail(invite.email) === wanted);
  if (earlier.some((invite) => invite.status === 'pending')) {
    return 'An invitation is already waiting for this email. Open it to resend or revoke it.';
  }
  if (earlier.some((invite) => invite.status === 'expired')) {
    return 'An earlier invitation to this email has expired. Open it and send it again.';
  }
  return null;
}

export interface InviteTiming {
  main: string;
  sub: string;
}

/** The two lines under "Timing" in the table: what matters now, and a date. `formatDate` turns an ISO time into text. */
export function inviteTiming(invite: Invite, now: Date, formatDate: (iso: string) => string): InviteTiming {
  if (invite.status === 'pending') {
    return { main: inviteExpiryLabel(invite.expires_at, now), sub: `Sent ${formatDate(invite.created_at)}` };
  }
  if (invite.status === 'accepted') return { main: 'Accepted', sub: formatDate(invite.used_at ?? invite.created_at) };
  if (invite.status === 'revoked') return { main: 'Revoked', sub: formatDate(invite.revoked_at ?? invite.created_at) };
  if (invite.status === 'expired') return { main: 'Expired', sub: formatDate(invite.expires_at) };
  return { main: 'Unknown', sub: formatDate(invite.created_at) };
}

/** Who sent the invitation. The name is empty when that admin has since been removed. */
export function invitedByLabel(invite: Invite): string {
  return invite.invited_by_name ? `Invited by ${invite.invited_by_name}` : 'Invited by a former admin';
}
