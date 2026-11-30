import type { InviteStatus } from '../types/invite.types';

const STATUS_LABELS: Record<InviteStatus, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  revoked: 'Revoked',
  expired: 'Expired',
};

export function inviteStatusLabel(status: InviteStatus): string {
  return STATUS_LABELS[status];
}

/** Only an invitation that is still waiting can be cancelled. The backend enforces this too. */
export function canRevokeInvite(status: InviteStatus): boolean {
  return status === 'pending';
}

/** Only an invitation that is still waiting can be sent again. The backend enforces this too. */
export function canResendInvite(status: InviteStatus): boolean {
  return status === 'pending';
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Returns a message for the person filling in the invite form, or null when it is fine to send. */
export function validateInviteForm(email: string, roleId: string): string | null {
  if (!EMAIL_PATTERN.test(email.trim())) return 'Enter a valid email address.';
  if (!roleId) return 'Choose a role for this person.';
  return null;
}
