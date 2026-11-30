import { describe, expect, it } from 'vitest';
import { billingFormDirty, validateBillingForm } from '@/features/pricing/lib/billing-form';

const LIMITS = { minMinutes: 0, maxMinutes: 60 };

describe('validateBillingForm', () => {
  it('turns whole minutes into settings, ignoring spaces around them', () => {
    expect(validateBillingForm({ grace: ' 5 ', door: '1' }, LIMITS)).toEqual({
      ok: true,
      value: { overtimeGraceMinutes: 5, doorCloseFreeMinutes: 1 },
    });
  });

  it('accepts both ends of the allowed range', () => {
    expect(validateBillingForm({ grace: '0', door: '60' }, LIMITS).ok).toBe(true);
  });

  it('refuses anything that is not a whole number of minutes', () => {
    for (const bad of ['', ' ', 'abc', '5.5', '-1', '1e2']) {
      expect(validateBillingForm({ grace: bad, door: '1' }, LIMITS).ok, JSON.stringify(bad)).toBe(false);
    }
  });

  it('names the allowed range when a number is outside it', () => {
    const result = validateBillingForm({ grace: '61', door: '1' }, LIMITS);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.grace).toBe('Overtime grace must be between 0 and 60 minutes');
  });

  it('reports a problem for each bad field at once', () => {
    const result = validateBillingForm({ grace: 'x', door: '99' }, LIMITS);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.grace).toBe('Overtime grace must be a whole number of minutes');
      expect(result.errors.door).toBe('Door-close free window must be between 0 and 60 minutes');
    }
  });
});

describe('billingFormDirty', () => {
  const settings = { overtimeGraceMinutes: 5, doorCloseFreeMinutes: 1 };

  it('is true only when what is typed differs from what is saved', () => {
    expect(billingFormDirty(settings, { grace: '5', door: '1' })).toBe(false);
    expect(billingFormDirty(settings, { grace: ' 5 ', door: '1' })).toBe(false);
    expect(billingFormDirty(settings, { grace: '6', door: '1' })).toBe(true);
    expect(billingFormDirty(settings, { grace: '5', door: '' })).toBe(true);
  });
});
