'use client';

import { useCallback, useState } from 'react';
import { resendInvite, revokeInvite, sendInvite } from '../api/people.api';

export interface InviteActions {
  busy: boolean;
  /** The backend's own sentence when the last action failed, or an empty string. */
  error: string;
  /** Each action returns true when it worked, false when it failed (the reason is in `error`). */
  send: (email: string, roleId: string) => Promise<boolean>;
  resend: (inviteId: string) => Promise<boolean>;
  revoke: (inviteId: string) => Promise<boolean>;
  clearError: () => void;
}

/** Sends, resends and revokes invitations, then calls onChanged so the page lists reload. */
export function useInviteActions(onChanged: () => Promise<void> | void): InviteActions {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = useCallback(
    async (action: () => Promise<void>): Promise<boolean> => {
      setBusy(true);
      setError('');
      try {
        await action();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'That action failed');
        setBusy(false);
        return false;
      }
      try {
        await onChanged();
      } catch {
        // The change itself is saved. If reloading the lists fails, the page shows its own error.
      } finally {
        setBusy(false);
      }
      return true;
    },
    [onChanged],
  );

  const send = useCallback((email: string, roleId: string) => run(() => sendInvite(email, roleId)), [run]);
  const resend = useCallback((inviteId: string) => run(() => resendInvite(inviteId)), [run]);
  const revoke = useCallback((inviteId: string) => run(() => revokeInvite(inviteId)), [run]);
  const clearError = useCallback(() => setError(''), []);

  return { busy, error, send, resend, revoke, clearError };
}
