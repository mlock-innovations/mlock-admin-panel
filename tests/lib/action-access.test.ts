import { describe, expect, it } from 'vitest';
import { ACTION_RULES, canDo, type ActionId } from '@/lib/action-access';
import { BACKEND_PERMISSIONS } from '../helpers/backend-permissions';

const IDS = Object.keys(ACTION_RULES) as ActionId[];

describe('ACTION_RULES', () => {
  it('only asks for permissions the backend really has', () => {
    for (const id of IDS) {
      const { resource, action } = ACTION_RULES[id];
      expect(BACKEND_PERMISSIONS[resource], id + ': unknown area ' + resource).toBeDefined();
      expect(BACKEND_PERMISSIONS[resource]?.includes(action), id + ': ' + resource + ' has no ' + action).toBe(true);
    }
  });

  it('never asks for plain read, because viewing is what the page rule already checks', () => {
    for (const id of IDS) expect(ACTION_RULES[id].action, id).not.toBe('read');
  });

  it('matches what the backend demands for each action', () => {
    expect(ACTION_RULES['alerts.handle']).toEqual({ resource: 'payments', action: 'handle_alerts' });
    expect(ACTION_RULES['refunds.issue']).toEqual({ resource: 'payments', action: 'refund' });
    expect(ACTION_RULES['stations.change']).toEqual({ resource: 'stations', action: 'write' });
    expect(ACTION_RULES['lockers.change']).toEqual({ resource: 'lockers', action: 'write' });
    expect(ACTION_RULES['bookings.override']).toEqual({ resource: 'bookings', action: 'override' });
    expect(ACTION_RULES['users.change']).toEqual({ resource: 'users', action: 'write' });
    expect(ACTION_RULES['wallet.adjust']).toEqual({ resource: 'wallet', action: 'reconciliation' });
    expect(ACTION_RULES['pricing.change']).toEqual({ resource: 'pricing', action: 'write' });
    expect(ACTION_RULES['coupons.create']).toEqual({ resource: 'coupons', action: 'write' });
    expect(ACTION_RULES['coupons.deactivate']).toEqual({ resource: 'coupons', action: 'deactivate' });
    expect(ACTION_RULES['app-content.change']).toEqual({ resource: 'app_content', action: 'write' });
    expect(ACTION_RULES['templates.change']).toEqual({ resource: 'notifications', action: 'write' });
    expect(ACTION_RULES['broadcast.send']).toEqual({ resource: 'notifications', action: 'broadcast' });
    expect(ACTION_RULES['support.update']).toEqual({ resource: 'support_tickets', action: 'write' });
    expect(ACTION_RULES['roles.change']).toEqual({ resource: 'roles', action: 'write' });
    expect(ACTION_RULES['invites.change']).toEqual({ resource: 'invites', action: 'write' });
    expect(ACTION_RULES['simulator.use']).toEqual({ resource: 'hardware', action: 'write' });
  });
});

describe('canDo', () => {
  it('allows an admin who holds the action', () => {
    expect(canDo({ stations: ['read', 'write'] }, 'stations.change')).toBe(true);
  });

  it('refuses a view-only admin', () => {
    expect(canDo({ stations: ['read'] }, 'stations.change')).toBe(false);
  });

  it('does not treat write as override', () => {
    expect(canDo({ bookings: ['read', 'write'] }, 'bookings.override')).toBe(false);
    expect(canDo({ bookings: ['read', 'override'] }, 'bookings.override')).toBe(true);
  });

  it('keeps coupon create and coupon deactivate apart', () => {
    expect(canDo({ coupons: ['read', 'write'] }, 'coupons.deactivate')).toBe(false);
    expect(canDo({ coupons: ['read', 'deactivate'] }, 'coupons.create')).toBe(false);
  });

  it('lets full access through', () => {
    expect(canDo({ all: true }, 'wallet.adjust')).toBe(true);
  });

  it('refuses an admin with no permissions at all', () => {
    expect(canDo({}, 'users.change')).toBe(false);
  });
});
