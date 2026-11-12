'use client';

import { useAdmin } from './admin-context';
import { canDo, type ActionId } from './action-access';

/**
 * Whether the signed-in admin may do this action. Use it to decide whether to show a button.
 * While the admin is still loading the answer is "no", so a button never flashes up for someone who may not use it.
 */
export function useCan(id: ActionId): boolean {
  const { admin } = useAdmin();
  return admin ? canDo(admin.permissions, id) : false;
}
