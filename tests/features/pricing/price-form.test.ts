import { describe, expect, it } from 'vitest';
import { describeTarget, initialForm, matchesRule, paiseToInput, validatePriceForm } from '@/features/pricing/lib/price-form';
import type { PriceTarget, PricingRule } from '@/features/pricing/types/pricing.types';

let nextId = 0;
function rule(overrides: Partial<PricingRule>): PricingRule {
  nextId += 1;
  return {
    id: `rule-${nextId}`,
    name: 'Rule',
    size: 'small',
    stationId: null,
    stationName: null,
    pricePerHourPaise: 4000,
    minDurationMinutes: 30,
    maxDurationMinutes: 1440,
    isActive: true,
    inEffect: true,
    validFrom: '2026-10-01T00:00:00.000Z',
    validUntil: null,
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
    ...overrides,
  };
}

const DEFAULT_MEDIUM = rule({ size: 'medium', pricePerHourPaise: 6000, minDurationMinutes: 30, maxDurationMinutes: 1440 });
const AIRPORT_MEDIUM = rule({ size: 'medium', stationId: 'st-a', stationName: 'Airport', pricePerHourPaise: 9050, minDurationMinutes: 60, maxDurationMinutes: 720 });
const RULES: PricingRule[] = [DEFAULT_MEDIUM, AIRPORT_MEDIUM];

const airport: PriceTarget = { stationId: 'st-a', stationName: 'Airport', size: 'medium' };
const busStand: PriceTarget = { stationId: 'st-b', stationName: 'Bus Stand', size: 'medium' };
const cityMallLarge: PriceTarget = { stationId: 'st-c', stationName: 'City Mall', size: 'large' };
const defaultMedium: PriceTarget = { stationId: null, stationName: null, size: 'medium' };

describe('paiseToInput', () => {
  it('writes whole rupees plainly and other prices with two decimals', () => {
    expect(paiseToInput(4000)).toBe('40');
    expect(paiseToInput(4050)).toBe('40.50');
    expect(paiseToInput(4005)).toBe('40.05');
    expect(paiseToInput(1)).toBe('0.01');
  });
});

describe('initialForm', () => {
  it("starts from the station's own price when it has one", () => {
    expect(initialForm(RULES, airport)).toEqual({ price: '90.50', min: '60', max: '720' });
  });

  it('starts from the default price when the station has none of its own', () => {
    expect(initialForm(RULES, busStand)).toEqual({ price: '60', min: '30', max: '1440' });
  });

  it('is blank with 30 minutes to 24 hours when no price exists anywhere', () => {
    expect(initialForm(RULES, cityMallLarge)).toEqual({ price: '', min: '30', max: '1440' });
    expect(initialForm([], defaultMedium)).toEqual({ price: '', min: '30', max: '1440' });
  });
});

describe('validatePriceForm', () => {
  it('turns a good form into paise and minutes', () => {
    expect(validatePriceForm({ price: '40.5', min: '30', max: '1440' })).toEqual({
      ok: true,
      value: { pricePerHourPaise: 4050, minDurationMinutes: 30, maxDurationMinutes: 1440 },
    });
  });

  it('reports a problem for every bad field at once', () => {
    const result = validatePriceForm({ price: 'abc', min: '5', max: '99999' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.price).toBeDefined();
      expect(result.errors.min).toBeDefined();
      expect(result.errors.max).toBeDefined();
    }
  });

  it('refuses a maximum that is not longer than the minimum', () => {
    for (const [min, max] of [['60', '60'], ['60', '30']] as const) {
      const result = validatePriceForm({ price: '40', min, max });
      expect(result.ok, `${min} to ${max}`).toBe(false);
      if (!result.ok) {
        expect(result.errors.max).toBe('Maximum must be longer than the minimum');
        expect(result.errors.min).toBeUndefined();
      }
    }
  });
});

describe('matchesRule', () => {
  it('is true only when price, minimum and maximum all match the saved rule', () => {
    expect(matchesRule(AIRPORT_MEDIUM, { pricePerHourPaise: 9050, minDurationMinutes: 60, maxDurationMinutes: 720 })).toBe(true);
    expect(matchesRule(AIRPORT_MEDIUM, { pricePerHourPaise: 9000, minDurationMinutes: 60, maxDurationMinutes: 720 })).toBe(false);
    expect(matchesRule(AIRPORT_MEDIUM, { pricePerHourPaise: 9050, minDurationMinutes: 60, maxDurationMinutes: 1440 })).toBe(false);
  });
});

describe('describeTarget', () => {
  it('words the title and subtitle for each situation', () => {
    expect(describeTarget(RULES, airport, 'Medium')).toEqual({ title: 'Medium at Airport', subtitle: 'This station has its own price.' });
    expect(describeTarget(RULES, busStand, 'Medium')).toEqual({
      title: 'Medium at Bus Stand',
      subtitle: 'Uses the default price of ₹60 per hour. Saving creates a price for this station only.',
    });
    expect(describeTarget(RULES, cityMallLarge, 'Large')).toEqual({
      title: 'Large at City Mall',
      subtitle: 'No price yet, so customers cannot book this size here.',
    });
    expect(describeTarget(RULES, defaultMedium, 'Medium')).toEqual({
      title: 'Medium, default price',
      subtitle: 'Used at every station that has no price of its own.',
    });
  });
});
