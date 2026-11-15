import { describe, expect, it } from 'vitest';
import {
  baseAmountPaise,
  buildMatrix,
  countRows,
  defaultCells,
  filterRows,
  formatPrice,
  overtimePaise,
  parseMinutes,
  parseRupees,
  quoteLines,
  resolveCell,
  ruleInEffect,
  stationsUsingDefault,
} from '@/features/pricing/lib/pricing-matrix';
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
const BUS_MEDIUM_OFF = rule({ size: 'medium', stationId: 'st-b', pricePerHourPaise: 7000, isActive: false, inEffect: false });
const ALL_RULES: PricingRule[] = [DEFAULT_SMALL, DEFAULT_MEDIUM, AIRPORT_MEDIUM, BUS_MEDIUM_OFF];

describe('ruleInEffect', () => {
  it('ignores rules that are not in effect and rules for another size or place', () => {
    expect(ruleInEffect(ALL_RULES, 'st-b', 'medium')).toBeNull();
    expect(ruleInEffect(ALL_RULES, null, 'large')).toBeNull();
    expect(ruleInEffect(ALL_RULES, 'st-a', 'small')).toBeNull();
    expect(ruleInEffect(ALL_RULES, null, 'medium')?.id).toBe(DEFAULT_MEDIUM.id);
  });

  it('picks the newest start date when two rules are in effect for the same place', () => {
    const older = rule({ size: 'large', validFrom: '2026-09-01T00:00:00.000Z' });
    const newer = rule({ size: 'large', validFrom: '2026-10-05T00:00:00.000Z' });
    expect(ruleInEffect([older, newer], null, 'large')?.id).toBe(newer.id);
    expect(ruleInEffect([newer, older], null, 'large')?.id).toBe(newer.id);
  });
});

describe('resolveCell', () => {
  it("prefers the station's own price", () => {
    const cell = resolveCell(ALL_RULES, 'st-a', 'medium');
    expect(cell.source).toBe('own');
    expect(cell.rule?.pricePerHourPaise).toBe(9000);
  });

  it('falls back to the default when the own price is not in effect', () => {
    const cell = resolveCell(ALL_RULES, 'st-b', 'medium');
    expect(cell.source).toBe('default');
    expect(cell.rule?.pricePerHourPaise).toBe(6000);
  });

  it('reports no price when neither the station nor the default has one', () => {
    const cell = resolveCell(ALL_RULES, 'st-a', 'large');
    expect(cell).toEqual({ size: 'large', source: 'none', rule: null });
  });
});

describe('buildMatrix and the default prices', () => {
  const rows = buildMatrix(ALL_RULES, STATIONS, SIZES);

  it('has one row per station with a cell for every size and a count of own prices', () => {
    expect(rows.map((r) => r.stationName)).toEqual(['Airport', 'Bus Stand', 'City Mall']);
    expect(Object.keys(rows[0]?.cells ?? {})).toEqual(['small', 'medium', 'large', 'phone']);
    expect(rows.map((r) => r.ownCount)).toEqual([1, 0, 0]);
    expect(rows[0]?.cells['medium']?.source).toBe('own');
    expect(rows[1]?.cells['medium']?.source).toBe('default');
    expect(rows[2]?.cells['large']?.source).toBe('none');
  });

  it('lists the default price for each size, or none', () => {
    const cells = defaultCells(ALL_RULES, SIZES);
    expect(cells.map((c) => c.source)).toEqual(['default', 'default', 'none', 'none']);
    expect(cells[1]?.rule?.pricePerHourPaise).toBe(6000);
  });

  it('counts how many stations rely on the default for a size', () => {
    expect(stationsUsingDefault(rows, 'small')).toBe(3);
    expect(stationsUsingDefault(rows, 'medium')).toBe(2);
    expect(stationsUsingDefault(rows, 'large')).toBe(0);
  });

  it('counts and filters rows by own prices', () => {
    expect(countRows(rows)).toEqual({ all: 3, custom: 1, defaults: 2 });
    expect(filterRows(rows, 'all', '').length).toBe(3);
    expect(filterRows(rows, 'custom', '').map((r) => r.stationName)).toEqual(['Airport']);
    expect(filterRows(rows, 'defaults', '').map((r) => r.stationName)).toEqual(['Bus Stand', 'City Mall']);
  });

  it('searches station names without caring about case or surrounding spaces', () => {
    expect(filterRows(rows, 'all', '  BUS ').map((r) => r.stationName)).toEqual(['Bus Stand']);
    expect(filterRows(rows, 'defaults', 'mall').map((r) => r.stationName)).toEqual(['City Mall']);
    expect(filterRows(rows, 'custom', 'mall')).toEqual([]);
  });
});

describe('customer price arithmetic', () => {
  it('matches the server for known cases', () => {
    expect(baseAmountPaise(6000, 30)).toBe(3000);
    expect(baseAmountPaise(4000, 45)).toBe(3000);
    expect(baseAmountPaise(103, 570)).toBe(979);
  });

  it('matches exact round-half-up arithmetic for every minute from 30 to 1440', () => {
    for (const rate of [100, 103, 122, 3001, 3050, 6000, 7999]) {
      for (let minutes = 30; minutes <= 1440; minutes++) {
        expect(baseAmountPaise(rate, minutes), `${rate} paise per hour for ${minutes} minutes`).toBe(Math.floor((2 * rate * minutes + 60) / 120));
      }
    }
  });

  it('rounds overtime up to a whole paisa without float error', () => {
    expect(overtimePaise(1000, 30)).toBe(500);
    expect(overtimePaise(1000, 1)).toBe(17);
    for (const rate of [1000, 4000, 8000]) {
      for (let minutes = 1; minutes <= 60; minutes++) {
        expect(overtimePaise(rate, minutes), `${rate} paise per hour, ${minutes} minutes`).toBe(Math.floor((rate * minutes + 59) / 60));
      }
    }
  });

  it('lists customer prices for useful booking lengths inside the limits', () => {
    const lines = quoteLines(6000, 30, 1440);
    expect(lines.map((l) => l.minutes)).toEqual([30, 60, 120, 240, 1440]);
    expect(lines.map((l) => l.paise)).toEqual([3000, 6000, 12000, 24000, 144000]);
    expect(quoteLines(6000, 45, 90).map((l) => l.minutes)).toEqual([45, 60, 90]);
  });
});

describe('form parsing', () => {
  it('turns rupees into paise without float rounding', () => {
    expect(parseRupees('40')).toEqual({ ok: true, paise: 4000 });
    expect(parseRupees('40.5')).toEqual({ ok: true, paise: 4050 });
    expect(parseRupees('40.50')).toEqual({ ok: true, paise: 4050 });
    expect(parseRupees('1.01')).toEqual({ ok: true, paise: 101 });
    expect(parseRupees('1.00')).toEqual({ ok: true, paise: 100 });
    expect(parseRupees(' ₹ 40 ')).toEqual({ ok: true, paise: 4000 });
    expect(parseRupees('10000')).toEqual({ ok: true, paise: 1_000_000 });
    expect(parseRupees('0.01')).toEqual({ ok: true, paise: 1 });
  });

  it('refuses empty, non-numeric, too precise, zero and too large prices', () => {
    for (const bad of ['', '   ', 'abc', '40.505', '4 0', '-5', '0', '0.00', '10000.01', '100000']) {
      expect(parseRupees(bad).ok, JSON.stringify(bad)).toBe(false);
    }
  });

  it('accepts whole minutes from 30 to 10080 only', () => {
    expect(parseMinutes('30', 'Minimum')).toEqual({ ok: true, minutes: 30 });
    expect(parseMinutes(' 10080 ', 'Maximum')).toEqual({ ok: true, minutes: 10080 });
    for (const bad of ['', '29', '10081', '45.5', 'abc', '-30']) {
      expect(parseMinutes(bad, 'Minimum').ok, JSON.stringify(bad)).toBe(false);
    }
  });
});

describe('formatPrice', () => {
  it('shows whole rupees without decimals and every other price with two', () => {
    expect(formatPrice(4000)).toBe('₹40');
    expect(formatPrice(4050)).toBe('₹40.50');
    expect(formatPrice(105)).toBe('₹1.05');
    expect(formatPrice(1)).toBe('₹0.01');
    expect(formatPrice(1_000_000)).toBe('₹10,000');
    expect(formatPrice(12_345_678)).toBe('₹1,23,456.78');
  });
});
