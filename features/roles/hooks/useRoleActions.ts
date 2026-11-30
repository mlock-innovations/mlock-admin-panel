'use client';

import { useCallback, useState } from 'react';
import { createRole, deleteRole, updateRole } from '../api/roles.api';
import type { RoleInput } from '../types/role.types';

/**
 * Saving and deleting a role. `onChanged` runs after a successful change, to reload the lists.
 * Each action returns true when it worked, so the caller can close the panel.
 */
export function useRoleActions(onChanged: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = useCallback(
    async (action: () => Promise<void>, fallbackMessage: string): Promise<boolean> => {
      setBusy(true);
      setError('');
      try {
        await action();
        await onChanged();
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : fallbackMessage);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [onChanged],
  );

  const save = useCallback(
    (roleId: string, changes: Partial<RoleInput>): Promise<boolean> => run(async () => void (await updateRole(roleId, changes)), 'Could not save the role.'),
    [run],
  );

  const create = useCallback(
    (input: RoleInput): Promise<boolean> => run(async () => void (await createRole(input)), 'Could not create the role.'),
    [run],
  );

  const remove = useCallback((roleId: string): Promise<boolean> => run(() => deleteRole(roleId), 'Could not delete the role.'), [run]);

  const clearError = useCallback(() => setError(''), []);

  return { busy, error, save, create, remove, clearError };
}
