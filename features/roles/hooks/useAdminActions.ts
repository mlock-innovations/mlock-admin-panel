'use client';

import { useCallback, useState } from 'react';
import { reactivateAdmin, resetAdminMfa, suspendAdmin } from '../api/people.api';
import { assignRole } from '../api/roles.api';

export interface AdminActions {
  busy: boolean;
  /** The backend's own sentence when the last action failed, or an empty string. */
  error: string;
  /** Each action returns true when it worked, false when it failed (the reason is in `error`). */
  changeRole: (adminId: string, roleId: string) => Promise<boolean>;
  suspend: (adminId: string) => Promise<boolean>;
  reactivate: (adminId: string) => Promise<boolean>;
  resetMfa: (adminId: string) => Promise<boolean>;
  clearError: () => void;
}

/** Runs the actions on another admin, then calls onChanged so the page lists reload. */
export function useAdminActions(onChanged: () => Promise<void> | void): AdminActions {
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

  const changeRole = useCallback((adminId: string, roleId: string) => run(() => assignRole(adminId, roleId)), [run]);
  const suspend = useCallback((adminId: string) => run(() => suspendAdmin(adminId)), [run]);
  const reactivate = useCallback((adminId: string) => run(() => reactivateAdmin(adminId)), [run]);
  const resetMfa = useCallback((adminId: string) => run(() => resetAdminMfa(adminId)), [run]);
  const clearError = useCallback(() => setError(''), []);

  return { busy, error, changeRole, suspend, reactivate, resetMfa, clearError };
}
