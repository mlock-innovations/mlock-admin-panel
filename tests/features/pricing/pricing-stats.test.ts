import { describe, expect, it } from 'vitest';
import { resolveCell } from '@/features/pricing/lib/pricing-matrix';
import { formatDifference, priceDifference, summarizePricing } from '@/features/pricing/lib/pricing-stats';
import type { PricingRule, PricingSizeOption, PricingStation } from '@/features/pricing/types/pricing.types';

const SIZES: PricingSizeOption[] = [
  { size: 'small', label: 'Small' },
  { size: 'medium', label: 'Medium' },
  { size: 'large', label: 'Large' },
  { size: 'phone', label: 'Phone Locker' },
];

const STATIONS: PricingStation[] = [
  { id: 'st-a', name: 'Airport' },
  { id: 'st-b', name: 'Bus Stand' },
  { id: 'st-c', name: 'City Mall' },
];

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

const DEFAULT_SMALL = rule({ size: 'small', pricePerHourPaise: 4000 });
const DEFAULT_MEDIUM = rule({ size: 'medium', pricePerHourPaise: 6000 });
const AIRPORT_MEDIUM = rule({ size: 'medium', stationId: 'st-a', pricePerHourPaise: 9000 });
const RULES: PricingRule[] = [DEFAULT_SMALL, DEFAULT_MEDIUM, AIRPORT_MEDIUM];

describe('summarizePricing', () => {
  it('counts stations, sizes, own prices and sizes nobody can book', () => {
    expect(summarizePricing(RULES, STATIONS, SIZES)).toEqual({
      lowestPaise: 4000,
      highestPaise: 6000,
      sizeCount: 4,
      sizesWithDefault: 2,
      stationCount: 3,
      stationsWithOwn: 1,
      stationsOnDefault: 2,
      ownPriceCount: 1,
      unsoldCount: 6,
    });
  });

  it('has no price range and zero counts when nothing is set up', () => {
    expect(summarizePricing([], [], SIZES)).toEqual({
      lowestPaise: null,
      highestPaise: null,
      sizeCount: 4,
      sizesWithDefault: 0,
      stationCount: 0,
      stationsWithOwn: 0,
      stationsOnDefault: 0,
      ownPriceCount: 0,
      unsoldCount: 0,
    });
  });

  it('has the same lowest and highest when every default costs the same', () => {
    const same = [rule({ size: 'small', pricePerHourPaise: 5000 }), rule({ size: 'medium', pricePerHourPaise: 5000 })];
    const summary = summarizePricing(same, [], SIZES);
    expect(summary.lowestPaise).toBe(5000);
    expect(summary.highestPaise).toBe(5000);
  });

  it('ignores rules that are not in effect', () => {
    const extra = [
      rule({ size: 'medium', stationId: 'st-b', pricePerHourPaise: 7000, isActive: false, inEffect: false }),
      rule({ size: 'large', pricePerHourPaise: 8000, inEffect: false }),
    ];
    expect(summarizePricing([...RULES, ...extra], STATIONS, SIZES)).toEqual(summarizePricing(RULES, STATIONS, SIZES));
  });
});

describe('priceDifference', () => {
  it('is the own price minus the default, and null when there is nothing to compare', () => {
    expect(priceDifference(resolveCell(RULES, 'st-a', 'medium'), DEFAULT_MEDIUM)).toBe(3000);
    const cheaper = [DEFAULT_MEDIUM, rule({ size: 'medium', stationId: 'st-a', pricePerHourPaise: 5000 })];
    expect(priceDifference(resolveCell(cheaper, 'st-a', 'medium'), DEFAULT_MEDIUM)).toBe(-1000);
    expect(priceDifference(resolveCell(RULES, 'st-b', 'medium'), DEFAULT_MEDIUM)).toBeNull();
    expect(priceDifference(resolveCell(RULES, 'st-a', 'medium'), null)).toBeNull();
  });
});

describe('formatDifference', () => {
  it('writes a signed rupee amount', () => {
    expect(formatDifference(3000)).toBe('+₹30');
    expect(formatDifference(-1050)).toBe('−₹10.50');
    expect(formatDifference(50)).toBe('+₹0.50');
  });
});
