import { describe, expect, it } from 'vitest';
import { describeCoupon, describeCouponRules, rupeesText, type CouponRules } from '../../features/coupons/lib/coupon-rules';
import type { CouponUsageResponse } from '../../features/coupons/types/coupon.types';

type CouponInfo = CouponUsageResponse['coupon'];

const NOW = new Date('2026-10-19T12:00:00.000Z');

function rules(overrides: Partial<CouponRules> = {}): CouponRules {
  return {
    minBookingPaise: 0,
    maxUsesPerUser: 1,
    maxUses: null,
    validFrom: '2026-10-18T12:00',
    validUntil: null,
    ...overrides,
  };
}

function makeInfo(overrides: Partial<CouponInfo> = {}): CouponInfo {
  return {
    id: 'coupon-1',
    code: 'SAVE20',
    description: null,
    discount_type: 'percentage',
    discount_value: 50,
    max_discount_paise: 5000,
    min_booking_paise: 20000,
    max_uses: 100,
    max_uses_per_user: 1,
    current_uses: 0,
    is_active: true,
    valid_from: '2026-10-18T12:00:00.000Z',
    valid_until: '2026-11-20T12:00:00.000Z',
    created_at: '2026-10-18T12:00:00.000Z',
    ...overrides,
  };
}

describe('rupeesText', () => {
  it('drops the decimals for whole rupees and keeps them when there are paise', () => {
    expect(rupeesText(25000)).toBe('₹250');
    expect(rupeesText(9950)).toBe('₹99.50');
    expect(rupeesText(100)).toBe('₹1');
    expect(rupeesText(0)).toBe('₹0');
    expect(rupeesText(150000)).toBe('₹1,500');
  });
});

describe('describeCouponRules', () => {
  it('describes a coupon with no limits', () => {
    expect(describeCouponRules(rules())).toEqual([
      'No minimum booking',
      'Once per customer',
      'No total limit',
      'Valid from 18 Oct 2026, no end date',
    ]);
  });

  it('describes a coupon with a minimum, limits and an end date', () => {
    expect(describeCouponRules(rules({ minBookingPaise: 25000, maxUsesPerUser: 3, maxUses: 10, validUntil: '2026-11-20T12:00' }))).toEqual([
      'Bookings of ₹250 or more',
      'Up to 3 uses per customer',
      'First 10 uses only',
      'Valid 18 Oct 2026 to 20 Nov 2026',
    ]);
  });

  it('leaves out the dates line when there is no usable start date', () => {
    expect(describeCouponRules(rules({ validFrom: null }))).toHaveLength(3);
    expect(describeCouponRules(rules({ validFrom: 'not a date' }))).toHaveLength(3);
  });

  it('ignores an end date it cannot read', () => {
    expect(describeCouponRules(rules({ validUntil: 'nonsense' })).at(-1)).toBe('Valid from 18 Oct 2026, no end date');
  });
});

describe('describeCoupon', () => {
  it('writes the discount line and the status', () => {
    const details = describeCoupon(makeInfo(), NOW);
    expect(details.headline).toBe('50% off (max ₹50)');
    expect(details.status).toBe('active');
  });

  it('reports a switched-off coupon as inactive', () => {
    expect(describeCoupon(makeInfo({ is_active: false }), NOW).status).toBe('inactive');
  });

  it('builds the rule lines from the coupon fields', () => {
    expect(describeCoupon(makeInfo({ max_uses_per_user: 2 }), NOW).rules).toEqual([
      'Bookings of ₹200 or more',
      'Up to 2 uses per customer',
      'First 100 uses only',
      'Valid 18 Oct 2026 to 20 Nov 2026',
    ]);
  });

  it('passes the description through, and treats a blank one as none', () => {
    expect(describeCoupon(makeInfo({ description: 'Festival offer' }), NOW).description).toBe('Festival offer');
    expect(describeCoupon(makeInfo({ description: '   ' }), NOW).description).toBeNull();
    expect(describeCoupon(makeInfo({ description: null }), NOW).description).toBeNull();
  });

  it('says when the coupon was created', () => {
    expect(describeCoupon(makeInfo(), NOW).created).toBe('Created 18 Oct 2026');
  });
});
