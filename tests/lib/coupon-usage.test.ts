import { describe, expect, it } from 'vitest';
import {
  buildUsageStats,
  hasMoreUsage,
  isAtUserLimit,
  mergeUsageRows,
  usageUserDetail,
  usageUserName,
  userUseLabel,
} from '../../features/coupons/lib/coupon-usage';
import type { CouponUsageResponse, CouponUsageRow } from '../../features/coupons/types/coupon.types';

interface ResponseOptions {
  current_uses?: number;
  max_uses?: number | null;
  max_uses_per_user?: number;
  unique_users?: number;
  total_discount_paise?: number;
}

function makeResponse(options: ResponseOptions = {}): CouponUsageResponse {
  return {
    coupon: {
      id: 'coupon-1',
      code: 'SAVE50',
      description: null,
      discount_type: 'flat',
      discount_value: 5000,
      max_discount_paise: null,
      min_booking_paise: 0,
      max_uses: options.max_uses === undefined ? null : options.max_uses,
      max_uses_per_user: options.max_uses_per_user ?? 1,
      current_uses: options.current_uses ?? 0,
      is_active: true,
      valid_from: '2026-10-01T00:00:00.000Z',
      valid_until: null,
      created_at: '2026-10-01T00:00:00.000Z',
    },
    summary: {
      total_uses: options.current_uses ?? 0,
      unique_users: options.unique_users ?? 0,
      total_discount_paise: options.total_discount_paise ?? 0,
    },
    usages: [],
    pagination: { limit: 50, offset: 0 },
  };
}

let counter = 0;
function makeRow(overrides: Partial<CouponUsageRow> = {}): CouponUsageRow {
  counter += 1;
  return {
    id: `usage-${counter}`,
    user_id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeee1234',
    full_name: 'Asha Rao',
    phone_number: '+919999999999',
    email: null,
    booking_id: `booking-${counter}`,
    invoice_number: `MLK-${counter}`,
    booking_status: 'completed',
    discount_paise: 5000,
    final_amount_paise: 10000,
    used_at: '2026-10-11T11:02:00.000Z',
    user_use_count: 1,
    ...overrides,
  };
}

describe('buildUsageStats', () => {
  it('returns the four cards in a fixed order', () => {
    expect(buildUsageStats(makeResponse()).map((stat) => [stat.key, stat.label])).toEqual([
      ['uses', 'Uses'],
      ['uniqueUsers', 'Unique users'],
      ['discountGiven', 'Discount given'],
      ['usesLeft', 'Uses left'],
    ]);
  });

  it('shows uses against the total limit when there is one', () => {
    const [uses] = buildUsageStats(makeResponse({ current_uses: 3, max_uses: 10 }));
    expect([uses?.value, uses?.caption, uses?.tone]).toEqual(['3 / 10', 'of total limit', 'info']);
  });

  it('shows only the count, and says so, when there is no total limit', () => {
    const [uses] = buildUsageStats(makeResponse({ current_uses: 1, max_uses: null }));
    expect([uses?.value, uses?.caption]).toEqual(['1', 'no total limit']);
  });

  it('warns when every allowed use has been taken', () => {
    const [uses] = buildUsageStats(makeResponse({ current_uses: 10, max_uses: 10 }));
    expect(uses?.tone).toBe('warning');
  });

  it('says plainly when nobody has used the coupon', () => {
    const [, unique] = buildUsageStats(makeResponse({ unique_users: 0 }));
    expect([unique?.value, unique?.caption]).toEqual(['0', 'Nobody yet']);
  });

  it('counts the different customers', () => {
    const [, unique] = buildUsageStats(makeResponse({ unique_users: 2 }));
    expect([unique?.value, unique?.caption]).toEqual(['2', 'Different customers']);
  });

  it('shows the discount given in rupees and paise', () => {
    const [, , given] = buildUsageStats(makeResponse({ total_discount_paise: 5000 }));
    expect([given?.value, given?.caption, given?.tone]).toEqual(['₹50.00', 'Taken off bookings', 'success']);
  });

  it('shows zero discount without colour', () => {
    const [, , given] = buildUsageStats(makeResponse({ total_discount_paise: 0 }));
    expect([given?.value, given?.caption, given?.tone]).toEqual(['₹0.00', 'Nothing given yet', 'neutral']);
  });

  it('shows how many uses are left under a total limit', () => {
    const left = buildUsageStats(makeResponse({ current_uses: 3, max_uses: 10 }))[3];
    expect([left?.value, left?.caption, left?.tone]).toEqual(['7', '10 in total', 'neutral']);
  });

  it('warns when none are left, and never shows less than zero', () => {
    const left = buildUsageStats(makeResponse({ current_uses: 12, max_uses: 10 }))[3];
    expect([left?.value, left?.tone]).toEqual(['0', 'warning']);
  });

  it('says unlimited when there is no total limit', () => {
    const left = buildUsageStats(makeResponse({ current_uses: 5, max_uses: null }))[3];
    expect([left?.value, left?.caption, left?.tone]).toEqual(['Unlimited', 'No total limit', 'neutral']);
  });
});

describe('mergeUsageRows', () => {
  it('adds new rows after the existing ones', () => {
    const first = makeRow();
    const second = makeRow();
    expect(mergeUsageRows([first], [second])).toEqual([first, second]);
  });

  it('skips rows that are already there, such as ones that shifted while paging', () => {
    const first = makeRow();
    const second = makeRow();
    expect(mergeUsageRows([first, second], [second, makeRow({ id: 'usage-new' })]).map((row) => row.id)).toEqual([first.id, second.id, 'usage-new']);
  });

  it('does not change the lists it was given', () => {
    const existing = [makeRow()];
    mergeUsageRows(existing, [makeRow()]);
    expect(existing).toHaveLength(1);
  });
});

describe('per-customer helpers', () => {
  it('is at the limit when the customer has used all their uses, or more', () => {
    expect(isAtUserLimit(makeRow({ user_use_count: 1 }), 1)).toBe(true);
    expect(isAtUserLimit(makeRow({ user_use_count: 4 }), 3)).toBe(true);
    expect(isAtUserLimit(makeRow({ user_use_count: 2 }), 3)).toBe(false);
  });

  it('writes the customer uses against their limit', () => {
    expect(userUseLabel(makeRow({ user_use_count: 2 }), 3)).toBe('2 / 3');
  });

  it('falls back to words when a customer has no name or phone', () => {
    expect(usageUserName(makeRow({ full_name: null }))).toBe('Unnamed user');
    expect(usageUserName(makeRow({ full_name: 'Asha Rao' }))).toBe('Asha Rao');
    expect(usageUserDetail(makeRow({ phone_number: null }))).toBe('No phone · EEEE1234');
    expect(usageUserDetail(makeRow({ phone_number: '+919999999999' }))).toBe('+919999999999 · EEEE1234');
  });
});

describe('hasMoreUsage', () => {
  it('offers more only while fewer rows are loaded than exist', () => {
    expect(hasMoreUsage(50, 120)).toBe(true);
    expect(hasMoreUsage(120, 120)).toBe(false);
    expect(hasMoreUsage(0, 0)).toBe(false);
  });
});
