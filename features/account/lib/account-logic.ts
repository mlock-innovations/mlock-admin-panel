import { PASSWORD_MAX_BYTES, PASSWORD_MIN_LENGTH } from '@/lib/security/password-policy';

export interface PasswordChangeInput {
  currentPassword: string;
  newPassword: string;
  confirm: string;
  code: string;
}

/** A plain-English message for the first problem found, or null when the form is ready to send. */
export function validatePasswordChange(input: PasswordChangeInput): string | null {
  if (!input.currentPassword) return 'Enter your current password.';
  if (input.newPassword.length < PASSWORD_MIN_LENGTH) {
    return `New password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (new TextEncoder().encode(input.newPassword).length > PASSWORD_MAX_BYTES) {
    return `New password is too long (maximum ${PASSWORD_MAX_BYTES} bytes; emoji and accented letters count as more than one).`;
  }
  if (input.newPassword === input.currentPassword) return 'Your new password must be different from your current one.';
  if (input.newPassword !== input.confirm) return 'The two new passwords do not match.';
  if (!/^\d{6}$/.test(input.code.trim())) return 'Enter the 6-digit code from your authenticator app.';
  return null;
}

const ACTION_LABELS: Record<string, string> = {
  ADMIN_LOGIN_SUCCEEDED: 'Signed in',
  ADMIN_LOGOUT: 'Signed out',
  ADMIN_PASSWORD_CHANGED: 'Changed your password',
  ADMIN_MFA_ENROLLED: 'Set up your authenticator',
  ADMIN_BACKUP_CODE_USED: 'Used a backup code',
  ADMIN_ACCOUNT_LOCKED: 'Account locked after too many wrong attempts',
  ADMIN_INVITE_ACCEPTED: 'Accepted the invitation and created this account',
  INVITE_ADMIN: 'Sent an invitation',
  INVITE_REVOKED: 'Withdrew an invitation',
  INVITE_RESENT: 'Resent an invitation',
  SUSPEND_ADMIN: 'Suspended an admin',
  REACTIVATE_ADMIN: 'Reactivated an admin',
  RESET_ADMIN_MFA: "Reset an admin's authenticator",
  CHANGE_ADMIN_USER_ROLE: "Changed an admin's role",
};

/** Plain-English name for an audit action. Unknown actions are tidied up instead of shown raw. */
export function activityLabel(action: string): string {
  const known = ACTION_LABELS[action];
  if (known) return known;
  const words = action.toLowerCase().split('_').filter(Boolean).join(' ');
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : 'Unknown action';
}

/** "Chrome on macOS" from a raw user-agent string. Brave reports itself as Chrome. */
export function describeBrowser(userAgent: string | null): string {
  if (!userAgent) return 'Unknown browser';
  const ua = userAgent;
  let browser = 'Unknown browser';
  if (/Edg\//.test(ua)) browser = 'Edge';
  else if (/OPR\/|Opera/.test(ua)) browser = 'Opera';
  else if (/Firefox\//.test(ua)) browser = 'Firefox';
  else if (/Chrome\/|CriOS\//.test(ua)) browser = 'Chrome';
  else if (/Safari\//.test(ua)) browser = 'Safari';

  let os = '';
  if (/iPhone|iPad|iPod/.test(ua)) os = 'iOS';
  else if (/Android/.test(ua)) os = 'Android';
  else if (/Windows/.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/.test(ua)) os = 'macOS';
  else if (/Linux/.test(ua)) os = 'Linux';
  return os ? `${browser} on ${os}` : browser;
}
