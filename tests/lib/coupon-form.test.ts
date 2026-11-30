import { describe, expect, it } from 'vitest';
import {
  buildCreatePayload,
  describeCouponPreview,
  emptyCouponForm,
  hasErrors,
  rupeesToPaise,
  toLocalInputValue,
  validateCouponForm,
  type CouponFormValues,
} from '../../features/coupons/lib/coupon-form';

// Local time, like the date fields in the form.
const NOW = new Date(2026, 9, 18, 12, 0);

function form(overrides: Partial<CouponFormValues> = {}): CouponFormValues {
  return {
    code: 'SAVE20',
    description: '',
    discountType: 'flat',
    discountValue: '50',
    maxDiscount: '',
    minBooking: '',
    maxUses: '',
    maxUsesPerUser: '1',
    validFrom: '2026-10-18T12:00',
    validUntil: '',
    ...overrides,
  };
}

describe('toLocalInputValue and emptyCouponForm', () => {
  it('writes a date the way a datetime-local field expects, in local time', () => {
    expect(toLocalInputValue(new Date(2026, 9, 18, 7, 2))).toBe('2026-10-18T07:02');
    expect(toLocalInputValue(new Date(2026, 0, 5, 0, 9))).toBe('2026-01-05T00:09');
  });

  it('starts with a flat coupon that begins now and can be used once per customer', () => {
    expect(emptyCouponForm(NOW)).toEqual({
      code: '',
      description: '',
      discountType: 'flat',
      discountValue: '',
      maxDiscount: '',
      minBooking: '',
      maxUses: '',
      maxUsesPerUser: '1',
      validFrom: '2026-10-18T12:00',
      validUntil: '',
    });
  });
});

describe('validateCouponForm', () => {
  it('accepts a complete, valid form', () => {
    expect(validateCouponForm(form(), NOW)).toEqual({});
  });

  it('wants a code of 3 to 50 characters', () => {
    expect(validateCouponForm(form({ code: 'AB' }), NOW).code).toBe('Use 3 to 50 characters.');
    expect(validateCouponForm(form({ code: 'A'.repeat(51) }), NOW).code).toBe('Use 3 to 50 characters.');
    expect(validateCouponForm(form({ code: 'ABC' }), NOW).code).toBeUndefined();
  });

  it('allows only letters, numbers, - and _ in the code, in any letter case', () => {
    expect(validateCouponForm(form({ code: 'SAVE 20' }), NOW).code).toBe('Use only letters, numbers, - and _ (no spaces).');
    expect(validateCouponForm(form({ code: 'save_20-a' }), NOW).code).toBeUndefined();
  });

  it('wants a flat amount above zero with at most 2 decimals', () => {
    const message = 'Enter an amount above ₹0, with at most 2 decimals.';
    for (const bad of ['0', 'abc', '10.555', '-5', '']) {
      expect(validateCouponForm(form({ discountValue: bad }), NOW).discountValue).toBe(message);
    }
    for (const good of ['50', '10.5', '0.01']) {
      expect(validateCouponForm(form({ discountValue: good }), NOW).discountValue).toBeUndefined();
    }
  });

  it('wants a whole percentage from 1 to 100', () => {
    const message = 'Enter a whole number from 1 to 100.';
    for (const bad of ['0', '101', '10.5', '', 'abc']) {
      expect(validateCouponForm(form({ discountType: 'percentage', discountValue: bad }), NOW).discountValue).toBe(message);
    }
    for (const good of ['1', '20', '100']) {
      expect(validateCouponForm(form({ discountType: 'percentage', discountValue: good }), NOW).discountValue).toBeUndefined();
    }
  });

  it('checks the maximum discount only for percentage coupons', () => {
    const message = 'Enter an amount in rupees above ₹0, or leave blank for no cap.';
    expect(validateCouponForm(form({ discountType: 'percentage', discountValue: '10', maxDiscount: '0' }), NOW).maxDiscount).toBe(message);
    expect(validateCouponForm(form({ discountType: 'percentage', discountValue: '10', maxDiscount: '' }), NOW).maxDiscount).toBeUndefined();
    expect(validateCouponForm(form({ discountType: 'percentage', discountValue: '10', maxDiscount: '100' }), NOW).maxDiscount).toBeUndefined();
    expect(validateCouponForm(form({ discountType: 'flat', maxDiscount: '0' }), NOW).maxDiscount).toBeUndefined();
  });

  it('accepts a blank minimum booking, and wants rupees otherwise', () => {
    expect(validateCouponForm(form({ minBooking: 'abc' }), NOW).minBooking).toBe('Enter an amount in rupees (0 or more).');
    for (const good of ['', '0', '100.5']) {
      expect(validateCouponForm(form({ minBooking: good }), NOW).minBooking).toBeUndefined();
    }
  });

  it('wants a whole number of at least 1 for uses per customer, or blank', () => {
    for (const bad of ['0', 'abc', '1.5']) {
      expect(validateCouponForm(form({ maxUsesPerUser: bad }), NOW).maxUsesPerUser).toBe('Enter a whole number, at least 1.');
    }
    for (const good of ['', '3']) {
      expect(validateCouponForm(form({ maxUsesPerUser: good }), NOW).maxUsesPerUser).toBeUndefined();
    }
  });

  it('wants a whole number of at least 1 for the total limit, or blank for unlimited', () => {
    for (const bad of ['0', 'abc']) {
      expect(validateCouponForm(form({ maxUses: bad }), NOW).maxUses).toBe('Enter a whole number, at least 1, or leave blank for unlimited.');
    }
    for (const good of ['', '10']) {
      expect(validateCouponForm(form({ maxUses: good }), NOW).maxUses).toBeUndefined();
    }
  });

  it('requires a start date', () => {
    expect(validateCouponForm(form({ validFrom: '' }), NOW).validFrom).toBe('Choose when the coupon starts.');
  });

  it('wants the end date to come after the start date', () => {
    expect(validateCouponForm(form({ validFrom: '2026-10-18T12:00', validUntil: '2026-10-18T12:00' }), NOW).validUntil).toBe('Must be after the start date.');
    expect(validateCouponForm(form({ validFrom: '2026-10-18T12:00', validUntil: '2026-10-17T12:00' }), NOW).validUntil).toBe('Must be after the start date.');
  });

  it('does not allow an end date that has already passed', () => {
    expect(validateCouponForm(form({ validFrom: '2026-10-01T00:00', validUntil: '2026-10-10T00:00' }), NOW).validUntil).toBe('Must be in the future.');
    expect(validateCouponForm(form({ validUntil: '2026-11-20T12:00' }), NOW).validUntil).toBeUndefined();
  });

  it('reports several problems at once, each on its own field', () => {
    const errors = validateCouponForm(form({ code: '', discountValue: '', validFrom: '' }), NOW);
    expect(Object.keys(errors).sort()).toEqual(['code', 'discountValue', 'validFrom']);
  });

  it('says whether there are any problems', () => {
    expect(hasErrors({})).toBe(false);
    expect(hasErrors({ code: 'Use 3 to 50 characters.' })).toBe(true);
  });
});

describe('rupeesToPaise', () => {
  it('converts typed rupees to whole paise without rounding errors', () => {
    const cases: [string, number][] = [
      ['0', 0],
      ['50', 5000],
      ['0.29', 29],
      ['0.07', 7],
      ['1.1', 110],
      ['19.9', 1990],
      ['100.50', 10050],
    ];
    for (const [text, paise] of cases) {
      expect(rupeesToPaise(text)).toBe(paise);
    }
  });
});

describe('buildCreatePayload', () => {
  it('builds a flat coupon with only the required fields', () => {
    const values = form({ code: '  save50 ', discountValue: '50' });
    expect(buildCreatePayload(values)).toEqual({
      code: 'SAVE50',
      discountType: 'flat',
      discountValue: 5000,
      minBookingPaise: 0,
      maxUsesPerUser: 1,
      validFrom: new Date(values.validFrom).toISOString(),
    });
  });

  it('builds a percentage coupon with every optional field', () => {
    const values = form({
      code: 'save10',
      description: ' Festival ',
      discountType: 'percentage',
      discountValue: '10',
      maxDiscount: '100',
      minBooking: '100',
      maxUses: '10',
      maxUsesPerUser: '2',
      validUntil: '2026-11-20T12:00',
    });
    expect(buildCreatePayload(values)).toEqual({
      code: 'SAVE10',
      description: 'Festival',
      discountType: 'percentage',
      discountValue: 10,
      maxDiscountPaise: 10000,
      minBookingPaise: 10000,
      maxUses: 10,
      maxUsesPerUser: 2,
      validFrom: new Date(values.validFrom).toISOString(),
      validUntil: new Date(values.validUntil).toISOString(),
    });
  });

  it('leaves the cap out of a flat coupon even if the field was filled in earlier', () => {
    expect(buildCreatePayload(form({ discountType: 'flat', maxDiscount: '100' }))).not.toHaveProperty('maxDiscountPaise');
  });

  it('uses 1 when uses per customer is left blank', () => {
    expect(buildCreatePayload(form({ maxUsesPerUser: '' })).maxUsesPerUser).toBe(1);
  });
});

describe('describeCouponPreview', () => {
  it('shows nothing until there is a code and a discount', () => {
    expect(describeCouponPreview(form({ code: '' }))).toBeNull();
    expect(describeCouponPreview(form({ code: '   ' }))).toBeNull();
    expect(describeCouponPreview(form({ discountValue: '' }))).toBeNull();
  });

  it('describes a flat coupon with no limits', () => {
    expect(describeCouponPreview(form())).toEqual({
      code: 'SAVE20',
      headline: '₹50 off',
      details: ['No minimum booking', 'Once per customer', 'No total limit', 'Valid from 18 Oct 2026, no end date'],
    });
  });

  it('describes a percentage coupon with a cap, a minimum, limits and an end date', () => {
    expect(
      describeCouponPreview(
        form({
          discountType: 'percentage',
          discountValue: '10',
          maxDiscount: '100',
          minBooking: '250',
          maxUses: '10',
          maxUsesPerUser: '3',
          validUntil: '2026-11-20T12:00',
        }),
      ),
    ).toEqual({
      code: 'SAVE20',
      headline: '10% off (max ₹100)',
      details: ['Bookings of ₹250 or more', 'Up to 3 uses per customer', 'First 10 uses only', 'Valid 18 Oct 2026 to 20 Nov 2026'],
    });
  });

  it('shows the code in capitals, as it will be saved', () => {
    expect(describeCouponPreview(form({ code: ' save20 ' }))?.code).toBe('SAVE20');
  });

  it('leaves out the dates line until there is a start date', () => {
    expect(describeCouponPreview(form({ validFrom: '' }))?.details).toHaveLength(3);
  });

  it('treats a blank uses-per-customer as once', () => {
    expect(describeCouponPreview(form({ maxUsesPerUser: '' }))?.details).toContain('Once per customer');
  });
});
