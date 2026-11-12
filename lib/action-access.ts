import { permissionsAllow, type PermissionMap } from './page-access';

export interface ActionRule {
  resource: string;
  action: string;
}

// Every button or form that changes data, and the permission the BACKEND demands for it.
// The backend is the real lock; this table only decides what the panel offers, so an admin is
// never shown a button the server will refuse. Keep each entry in step with the backend route
// it triggers (the page rule in page-access.ts covers viewing, so none of these asks for "read").
export const ACTION_RULES = {
  'alerts.handle': { resource: 'payments', action: 'handle_alerts' },
  'refunds.issue': { resource: 'payments', action: 'refund' },
  'stations.change': { resource: 'stations', action: 'write' },
  'lockers.change': { resource: 'lockers', action: 'write' },
  'bookings.override': { resource: 'bookings', action: 'override' },
  'users.change': { resource: 'users', action: 'write' },
  'wallet.adjust': { resource: 'wallet', action: 'reconciliation' },
  'pricing.change': { resource: 'pricing', action: 'write' },
  'coupons.create': { resource: 'coupons', action: 'write' },
  'coupons.deactivate': { resource: 'coupons', action: 'deactivate' },
  'app-content.change': { resource: 'app_content', action: 'write' },
  'templates.change': { resource: 'notifications', action: 'write' },
  'broadcast.send': { resource: 'notifications', action: 'broadcast' },
  'support.update': { resource: 'support_tickets', action: 'write' },
  'roles.change': { resource: 'roles', action: 'write' },
  'invites.change': { resource: 'invites', action: 'write' },
  'simulator.use': { resource: 'hardware', action: 'write' },
  'kiosk-devices.manage': { resource: 'hardware', action: 'write' },
} as const satisfies Record<string, ActionRule>;

export type ActionId = keyof typeof ACTION_RULES;

/** True when these permissions allow the named action. Exact match, like the backend. */
export function canDo(permissions: PermissionMap, id: ActionId): boolean {
  const rule: ActionRule = ACTION_RULES[id];
  return permissionsAllow(permissions, rule.resource, rule.action);
}
