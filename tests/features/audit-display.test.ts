import { describe, expect, it } from 'vitest';
import {
  AUDIT_ENTITY_OPTIONS,
  actionLabel,
  actionTone,
  buildChanges,
  entityHref,
  entityLabel,
  fieldLabel,
  formatAuditValue,
  isKnownAction,
  summarizeEntry,
} from '@/features/audit/lib/audit-display';

// How the Audit Log words things: plain labels for actions, fields and values, and the list of what changed.

// Every action that exists in the dev audit log today.
const REAL_ACTIONS = [
  'ADMIN_INVITE_ACCEPTED', 'ADMIN_LOGIN_SUCCEEDED', 'ADMIN_LOGOUT', 'ADMIN_MFA_ENROLLED', 'CANCEL_BOOKING',
  'CHANGE_ADMIN_USER_ROLE', 'CHECK_REFUND', 'CREATE_APP_FAQ', 'CREATE_COUPON', 'CREATE_PRICING_RULE',
  'CREATE_ROLE', 'CREATE_STATION', 'DEACTIVATE_COUPON', 'DEACTIVATE_USER', 'DELETE_ROLE', 'DELETE_STATION',
  'DELETE_STATION_PHOTO', 'EMERGENCY_OFFLINE', 'EMERGENCY_RESTORE', 'FORCE_COMPLETE_BOOKING', 'FORCE_UNLOCK_LOCKER',
  'INVITE_ADMIN', 'ISSUE_REFUND', 'MANUAL_WALLET_CREDIT', 'MANUAL_WALLET_DEBIT', 'REACTIVATE_ADMIN',
  'REACTIVATE_USER', 'RECOVER_STATION', 'REFUND_TO_WALLET_INSTEAD', 'REORDER_APP_FAQS', 'RESET_ADMIN_MFA',
  'RESET_STORAGE_PIN', 'RESOLVE_DOOR_OPEN_BOOKING', 'SEND_BROADCAST', 'SUSPEND_ADMIN', 'SYNC_PAYMENT_REFUNDS',
  'UPDATE_APP_FAQ', 'UPDATE_APP_SETTINGS', 'UPDATE_APP_VERSION_POLICY', 'UPDATE_BILLING_SETTINGS',
  'UPDATE_PRICING_RULE', 'UPDATE_ROLE', 'UPDATE_STATION_PROFILE', 'UPDATE_STATION_STATUS', 'UPDATE_SUPPORT_TICKET',
  'UPLOAD_STATION_PHOTO',
];

describe('actionLabel', () => {
  it('gives every action in the log a plain label', () => {
    for (const action of REAL_ACTIONS) {
      expect(isKnownAction(action)).toBe(true);
      const label = actionLabel(action);
      expect(label).not.toMatch(/_/);
      expect(label.charAt(0)).toBe(label.charAt(0).toUpperCase());
    }
  });

  it('uses clear wording for the actions that move money', () => {
    expect(actionLabel('ISSUE_REFUND')).toBe('Issued a refund');
    expect(actionLabel('MANUAL_WALLET_CREDIT')).toBe('Added money to a wallet');
    expect(actionLabel('MANUAL_WALLET_DEBIT')).toBe('Took money from a wallet');
  });

  it('turns an action it has never seen into sentence case instead of showing the code', () => {
    expect(isKnownAction('SOME_NEW_THING')).toBe(false);
    expect(actionLabel('SOME_NEW_THING')).toBe('Some new thing');
  });
});

describe('actionTone', () => {
  it('marks deletes, suspensions and cancellations as danger', () => {
    for (const action of ['DELETE_STATION', 'SUSPEND_ADMIN', 'DEACTIVATE_USER', 'CANCEL_BOOKING', 'EMERGENCY_OFFLINE']) {
      expect(actionTone(action)).toBe('danger');
    }
  });

  it('marks money movements and forced actions as warning', () => {
    for (const action of ['ISSUE_REFUND', 'MANUAL_WALLET_DEBIT', 'MANUAL_WALLET_CREDIT', 'FORCE_UNLOCK_LOCKER', 'RESET_STORAGE_PIN']) {
      expect(actionTone(action)).toBe('warning');
    }
  });

  it('marks creations and restorations as success', () => {
    for (const action of ['CREATE_COUPON', 'REACTIVATE_ADMIN', 'RECOVER_STATION', 'EMERGENCY_RESTORE']) {
      expect(actionTone(action)).toBe('success');
    }
  });

  it('marks edits as info and sign-ins as neutral', () => {
    expect(actionTone('UPDATE_PRICING_RULE')).toBe('info');
    expect(actionTone('SEND_BROADCAST')).toBe('info');
    expect(actionTone('ADMIN_LOGIN_SUCCEEDED')).toBe('neutral');
    expect(actionTone('ADMIN_LOGOUT')).toBe('neutral');
  });

  it('gives every real action a tone', () => {
    for (const action of REAL_ACTIONS) expect(['neutral', 'success', 'warning', 'danger', 'info']).toContain(actionTone(action));
  });
});

describe('entityLabel and AUDIT_ENTITY_OPTIONS', () => {
  it('names the record types in plain words', () => {
    expect(entityLabel('user')).toBe('Customer');
    expect(entityLabel('pricing_rule')).toBe('Price');
    expect(entityLabel('admin_user')).toBe('Admin');
  });

  it('turns an unknown type into sentence case', () => {
    expect(entityLabel('some_new_type')).toBe('Some new type');
  });

  it('offers every type that really occurs in the log as a filter, with no duplicates', () => {
    const values = AUDIT_ENTITY_OPTIONS.map((o) => o.value);
    for (const type of ['refund', 'payment', 'notification_broadcast', 'app_settings', 'station', 'booking', 'wallet']) expect(values).toContain(type);
    expect(new Set(values).size).toBe(values.length);
  });

  it('sorts the filter options by their label', () => {
    const labels = AUDIT_ENTITY_OPTIONS.map((o) => o.label);
    expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b)));
  });
});

describe('fieldLabel', () => {
  it('turns both spellings of a field name into the same readable label', () => {
    expect(fieldLabel('pricePerHourPaise')).toBe('Price per hour');
    expect(fieldLabel('lockers_affected')).toBe('Lockers affected');
    expect(fieldLabel('stationId')).toBe('Station ID');
  });

  it('knows the English and Hindi FAQ fields', () => {
    expect(fieldLabel('questionEn')).toBe('Question (English)');
    expect(fieldLabel('answerHi')).toBe('Answer (Hindi)');
    expect(fieldLabel('appQrUrl')).toBe('App QR address');
  });

  it('says Active for both spellings of the active flag', () => {
    expect(fieldLabel('isActive')).toBe('Active');
    expect(fieldLabel('is_active')).toBe('Active');
  });
});

describe('formatAuditValue', () => {
  it('shows paise as rupees', () => {
    expect(formatAuditValue('amountPaise', 6000)).toBe('₹60.00');
    expect(formatAuditValue('new_balance_paise', 15000)).toBe('₹150.00');
  });

  it('shows minutes as a duration', () => {
    expect(formatAuditValue('overtimeGraceMinutes', 5)).toBe('5 min');
    expect(formatAuditValue('doorCloseFreeMinutes', 90)).toBe('1h 30m');
  });

  it('shows yes, no and empty in words', () => {
    expect(formatAuditValue('isActive', true)).toBe('Yes');
    expect(formatAuditValue('isActive', false)).toBe('No');
    expect(formatAuditValue('reason', null)).toBe('Empty');
    expect(formatAuditValue('reason', '')).toBe('Empty');
    expect(formatAuditValue('reason', undefined)).toBe('Empty');
  });

  it('shows a date and time as a date', () => {
    expect(formatAuditValue('validFrom', '2026-10-01T00:00:00Z')).toMatch(/2026/);
  });

  it('keeps plain text and plain numbers as they are', () => {
    expect(formatAuditValue('name', 'Weekend price')).toBe('Weekend price');
    expect(formatAuditValue('maxUses', 100)).toBe('100');
  });

  it('lists a short array and counts a long one', () => {
    expect(formatAuditValue('ids', ['a', 'b'])).toBe('a, b');
    expect(formatAuditValue('ids', ['a', 'b', 'c', 'd', 'e', 'f', 'g'])).toBe('7 items');
    expect(formatAuditValue('ids', [])).toBe('Empty');
  });

  it('shows a small object as text and counts the fields of a big one', () => {
    expect(formatAuditValue('x', { a: 1 })).toBe('{"a":1}');
    const big = Object.fromEntries(Array.from({ length: 12 }, (_, i) => ['field' + i, 'value number ' + i]));
    expect(formatAuditValue('permissions', big)).toBe('12 fields');
  });
});

describe('buildChanges', () => {
  it('lists only the fields that changed when there is a before and an after', () => {
    const changes = buildChanges({ name: 'Weekend', pricePerHourPaise: 6000, isActive: true }, { name: 'Weekend', pricePerHourPaise: 7000, isActive: true });
    expect(changes).toEqual([{ field: 'pricePerHourPaise', label: 'Price per hour', kind: 'changed', before: '₹60.00', after: '₹70.00' }]);
  });

  it('ignores technical noise such as ids and timestamps', () => {
    const changes = buildChanges({ id: 'a', updatedAt: '2026-10-01T00:00:00Z', inEffect: false, name: 'A' }, { id: 'a', updatedAt: '2026-10-02T00:00:00Z', inEffect: true, name: 'B' });
    expect(changes.map((c) => c.field)).toEqual(['name']);
  });

  it('lists every new value when there is only an after', () => {
    const changes = buildChanges(null, { code: 'WELCOME', maxUses: 100 });
    expect(changes.map((c) => [c.field, c.kind, c.before, c.after])).toEqual([
      ['code', 'added', null, 'WELCOME'],
      ['maxUses', 'added', null, '100'],
    ]);
  });

  it('lists every old value when there is only a before', () => {
    const changes = buildChanges({ name: 'Old role' }, null);
    expect(changes).toEqual([{ field: 'name', label: 'Name', kind: 'removed', before: 'Old role', after: null }]);
  });

  it('puts the reason first', () => {
    const changes = buildChanges(null, { status: 'cancelled', reason: 'Customer asked' });
    expect(changes[0]?.field).toBe('reason');
  });

  it('treats equal nested values as unchanged', () => {
    expect(buildChanges({ permissions: { a: [1, 2] } }, { permissions: { a: [1, 2] } })).toEqual([]);
  });

  it('returns nothing when there is no data at all', () => {
    expect(buildChanges(null, null)).toEqual([]);
  });
});

describe('summarizeEntry', () => {
  it('shows the old and new value for a single change', () => {
    expect(summarizeEntry({ before_data: { pricePerHourPaise: 6000 }, after_data: { pricePerHourPaise: 7000 } })).toBe('Price per hour: ₹60.00 → ₹70.00');
  });

  it('says how many more fields changed', () => {
    const summary = summarizeEntry({ before_data: { a: 1, b: 1, c: 1 }, after_data: { a: 2, b: 2, c: 2 } });
    expect(summary).toBe('A: 1 → 2 and 2 more');
  });

  it('shows the first two new values for a creation', () => {
    expect(summarizeEntry({ before_data: null, after_data: { name: 'Indore Central', city: 'Indore', status: 'active' } })).toBe('Name: Indore Central, City: Indore and 1 more');
  });

  it('is empty when nothing was recorded', () => {
    expect(summarizeEntry({ before_data: null, after_data: null })).toBe('');
  });
});

describe('entityHref', () => {
  const id = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

  it('links a station, booking, customer or payment to its page', () => {
    expect(entityHref('station', id)).toContain('/stations');
    expect(entityHref('booking', id)).toContain('/bookings');
    expect(entityHref('user', id)).toContain('/users');
    expect(entityHref('payment', id)).toContain('/payments');
  });

  it('gives no link for other types, a missing id or an id that is not a real id', () => {
    expect(entityHref('role', id)).toBeNull();
    expect(entityHref('station', null)).toBeNull();
    expect(entityHref('station', 'not-an-id')).toBeNull();
  });
});
