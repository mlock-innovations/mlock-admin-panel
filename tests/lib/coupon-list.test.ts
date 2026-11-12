import { describe, expect, it } from 'vitest';
import {
  buildCouponChips,
  buildCouponStats,
  couponStatus,
  countByStatus,
  discountLabel,
  filterCoupons,
  usageLabel,
  usagePercent,
} from '../../features/coupons/lib/coupon-list';
import type { Coupon } from '../../features/coupons/types/coupon.types';

const NOW = new Date('2026-10-18T12:00:00.000Z');
const DAY_MS = 24 * 60 * 60 * 1000;

function daysFromNow(days: number): string {
  return new Date(NOW.getTime() + days * DAY_MS).toISOString();
}

let counter = 0;
function makeCoupon(overrides: Partial<Coupon> = {}): Coupon {
  counter += 1;
  return {
    id: `coupon-${counter}`,
    code: `CODE${counter}`,
    description: null,
    discount_type: 'flat',
    discount_value: 5000,
    max_discount_paise: null,
    min_booking_paise: 0,
    max_uses: null,
    max_uses_per_user: 1,
    current_uses: 0,
    is_active: true,
    valid_from: daysFromNow(-10),
    valid_until: null,
    created_at: daysFromNow(-10),
    unique_users: 0,
    total_discount_paise: 0,
    ...overrides,
  };
}

describe('couponStatus', () => {
  it('is active for a switched-on coupon inside its dates', () => {
    expect(couponStatus(makeCoupon(), NOW)).toBe('active');
  });

  it('is inactive when it has been switched off', () => {
    expect(couponStatus(makeCoupon({ is_active: false }), NOW)).toBe('inactive');
  });

  it('is expired once the end date has passed, even though it is still switched on', () => {
    expect(couponStatus(makeCoupon({ valid_until: daysFromNow(-1) }), NOW)).toBe('expired');
  });

  it('shows expired before inactive, as the table does today', () => {
    expect(couponStatus(makeCoupon({ is_active: false, valid_until: daysFromNow(-1) }), NOW)).toBe('expired');
  });

  it('is not expired at the exact moment of the end date', () => {
    expect(couponStatus(makeCoupon({ valid_until: NOW.toISOString() }), NOW)).toBe('active');
  });

  it('is scheduled when the start date is still in the future', () => {
    expect(couponStatus(makeCoupon({ valid_from: daysFromNow(2) }), NOW)).toBe('scheduled');
  });

  it('is used up when every allowed use has been taken', () => {
    expect(couponStatus(makeCoupon({ max_uses: 10, current_uses: 10 }), NOW)).toBe('used_up');
  });

  it('is not used up while uses remain, or when there is no total limit', () => {
    expect(couponStatus(makeCoupon({ max_uses: 10, current_uses: 9 }), NOW)).toBe('active');
    expect(couponStatus(makeCoupon({ max_uses: null, current_uses: 5000 }), NOW)).toBe('active');
  });
});

describe('filterCoupons', () => {
  const save20 = makeCoupon({ code: 'SAVE20', description: 'Festival offer' });
  const welcome = makeCoupon({ code: 'WELCOME', description: 'For new customers', is_active: false });
  const old = makeCoupon({ code: 'OLD10', valid_until: daysFromNow(-5) });
  const all = [save20, welcome, old];

  it('returns every coupon, in the same order, when nothing is filtered', () => {
    expect(filterCoupons(all, { status: '', query: '' }, NOW)).toEqual(all);
  });

  it('keeps only coupons with the chosen status', () => {
    expect(filterCoupons(all, { status: 'inactive', query: '' }, NOW)).toEqual([welcome]);
    expect(filterCoupons(all, { status: 'expired', query: '' }, NOW)).toEqual([old]);
  });

  it('searches the code without caring about letter case', () => {
    expect(filterCoupons(all, { status: '', query: 'save' }, NOW)).toEqual([save20]);
  });

  it('searches the description too', () => {
    expect(filterCoupons(all, { status: '', query: 'new customers' }, NOW)).toEqual([welcome]);
  });

  it('ignores spaces around the search text, and treats a blank search as no search', () => {
    expect(filterCoupons(all, { status: '', query: '  welcome  ' }, NOW)).toEqual([welcome]);
    expect(filterCoupons(all, { status: '', query: '   ' }, NOW)).toEqual(all);
  });

  it('applies the status and the search together', () => {
    expect(filterCoupons(all, { status: 'active', query: 'welcome' }, NOW)).toEqual([]);
    expect(filterCoupons(all, { status: 'active', query: 'save' }, NOW)).toEqual([save20]);
  });

  it('copes with coupons that have no description', () => {
    expect(filterCoupons([makeCoupon({ code: 'X1', description: null })], { status: '', query: 'zzz' }, NOW)).toEqual([]);
  });
});

describe('countByStatus', () => {
  it('counts each status and the total', () => {
    const coupons = [
      makeCoupon(),
      makeCoupon(),
      makeCoupon({ is_active: false }),
      makeCoupon({ valid_until: daysFromNow(-1) }),
      makeCoupon({ valid_from: daysFromNow(3) }),
      makeCoupon({ max_uses: 1, current_uses: 1 }),
    ];
    expect(countByStatus(coupons, NOW)).toEqual({ all: 6, active: 2, scheduled: 1, used_up: 1, expired: 1, inactive: 1 });
  });
});

describe('buildCouponChips', () => {
  it('always shows All, Active, Expired and Inactive, and hides empty Scheduled and Used up', () => {
    const chips = buildCouponChips({ all: 3, active: 2, scheduled: 0, used_up: 0, expired: 1, inactive: 0 });
    expect(chips.map((chip) => [chip.value, chip.label, chip.count])).toEqual([
      ['', 'All', 3],
      ['active', 'Active', 2],
      ['expired', 'Expired', 1],
      ['inactive', 'Inactive', 0],
    ]);
  });

  it('adds Scheduled and Used up in a fixed place when a coupon has that status', () => {
    const chips = buildCouponChips({ all: 4, active: 1, scheduled: 1, used_up: 1, expired: 1, inactive: 0 });
    expect(chips.map((chip) => chip.value)).toEqual(['', 'active', 'scheduled', 'used_up', 'expired', 'inactive']);
  });
});

describe('discountLabel', () => {
  it('shows a flat discount in rupees', () => {
    expect(discountLabel(makeCoupon({ discount_type: 'flat', discount_value: 5000 }))).toBe('₹50 off');
  });

  it('shows a percentage discount', () => {
    expect(discountLabel(makeCoupon({ discount_type: 'percentage', discount_value: 10 }))).toBe('10% off');
  });

  it('adds the cap when a percentage coupon has one', () => {
    expect(discountLabel(makeCoupon({ discount_type: 'percentage', discount_value: 10, max_discount_paise: 10000 }))).toBe('10% off (max ₹100)');
  });

  it('leaves the cap out when there is none', () => {
    expect(discountLabel(makeCoupon({ discount_type: 'percentage', discount_value: 15, max_discount_paise: null }))).toBe('15% off');
  });
});

describe('usageLabel and usagePercent', () => {
  it('shows uses against the limit, or says there is no limit', () => {
    expect(usageLabel(makeCoupon({ current_uses: 0, max_uses: 10 }))).toBe('0 / 10');
    expect(usageLabel(makeCoupon({ current_uses: 1, max_uses: null }))).toBe('1 / no limit');
  });

  it('gives a percentage only when there is a limit, never above 100', () => {
    expect(usagePercent(makeCoupon({ current_uses: 5, max_uses: 10 }))).toBe(50);
    expect(usagePercent(makeCoupon({ current_uses: 12, max_uses: 10 }))).toBe(100);
    expect(usagePercent(makeCoupon({ current_uses: 5, max_uses: null }))).toBeNull();
  });
});

describe('buildCouponStats', () => {
  it('returns the four cards in a fixed order', () => {
    const stats = buildCouponStats([], NOW);
    expect(stats.map((stat) => [stat.key, stat.label])).toEqual([
      ['activeCoupons', 'Active coupons'],
      ['redemptions', 'Redemptions'],
      ['discountGiven', 'Discount given'],
      ['endingSoon', 'Ending within 7 days'],
    ]);
  });

  it('says so plainly when there are no coupons yet', () => {
    const [active, redemptions, given, ending] = buildCouponStats([], NOW);
    expect([active?.value, active?.caption, active?.tone]).toEqual(['0', 'No coupons yet', 'neutral']);
    expect([redemptions?.value, redemptions?.caption]).toEqual(['0', 'Not used yet']);
    expect([given?.value, given?.caption, given?.tone]).toEqual(['₹0', 'Nothing given yet', 'neutral']);
    expect([ending?.value, ending?.caption, ending?.tone]).toEqual(['0', 'None ending soon', 'neutral']);
  });

  it('adds up uses and discount across all coupons', () => {
    const stats = buildCouponStats(
      [makeCoupon({ current_uses: 1, total_discount_paise: 5000 }), makeCoupon({ current_uses: 3, total_discount_paise: 2500 })],
      NOW,
    );
    expect(stats[1]?.value).toBe('4');
    expect(stats[2]?.value).toBe('₹75');
    expect(stats[2]?.tone).toBe('success');
  });

  it('counts only coupons that are really active, and says out of how many', () => {
    const stats = buildCouponStats([makeCoupon(), makeCoupon({ is_active: false }), makeCoupon({ valid_until: daysFromNow(-1) })], NOW);
    expect(stats[0]?.value).toBe('1');
    expect(stats[0]?.caption).toBe('3 in total');
    expect(stats[0]?.tone).toBe('success');
  });

  it('counts active coupons that end within 7 days, and nothing else', () => {
    const stats = buildCouponStats(
      [
        makeCoupon({ valid_until: daysFromNow(3) }),
        makeCoupon({ valid_until: daysFromNow(7) }),
        makeCoupon({ valid_until: daysFromNow(10) }),
        makeCoupon({ valid_until: null }),
        makeCoupon({ valid_until: daysFromNow(-1) }),
        makeCoupon({ valid_until: daysFromNow(2), is_active: false }),
      ],
      NOW,
    );
    expect(stats[3]?.value).toBe('2');
    expect(stats[3]?.tone).toBe('warning');
    expect(stats[3]?.caption).toBe('Active coupons about to end');
  });
});
