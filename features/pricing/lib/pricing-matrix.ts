import type { PricingRule, PricingSizeOption, PricingStation } from '../types/pricing.types';

/** Where the price a customer pays at a station comes from. */
export type PriceSource = 'own' | 'default' | 'none';

export interface PriceCell {
  size: string;
  source: PriceSource;
  /** The rule that sets the price: the station's own, else the all-stations default. Null when neither exists. */
  rule: PricingRule | null;
}

export interface MatrixRow {
  stationId: string;
  stationName: string;
  /** One cell per size, keyed by size. */
  cells: Record<string, PriceCell>;
  /** How many sizes have a price of their own at this station. */
  ownCount: number;
}

export type RowFilter = 'all' | 'custom' | 'defaults';

export interface RowCounts {
  all: number;
  custom: number;
  defaults: number;
}

/**
 * The rule that applies right now for a size at one place: a station, or null for the all-stations default.
 * When two rules are in effect the newest start date wins, as in the booking price lookup.
 */
export function ruleInEffect(rules: readonly PricingRule[], stationId: string | null, size: string): PricingRule | null {
  let best: PricingRule | null = null;
  for (const rule of rules) {
    if (!rule.inEffect || rule.size !== size || rule.stationId !== stationId) continue;
    if (best === null || rule.validFrom > best.validFrom) best = rule;
  }
  return best;
}

/** What a customer pays per hour for this size at this station, and why. */
export function resolveCell(rules: readonly PricingRule[], stationId: string, size: string): PriceCell {
  const own = ruleInEffect(rules, stationId, size);
  if (own) return { size, source: 'own', rule: own };
  const fallback = ruleInEffect(rules, null, size);
  if (fallback) return { size, source: 'default', rule: fallback };
  return { size, source: 'none', rule: null };
}

export function buildMatrix(rules: readonly PricingRule[], stations: readonly PricingStation[], sizes: readonly PricingSizeOption[]): MatrixRow[] {
  return stations.map((station) => {
    const cells: Record<string, PriceCell> = {};
    let ownCount = 0;
    for (const { size } of sizes) {
      const cell = resolveCell(rules, station.id, size);
      cells[size] = cell;
      if (cell.source === 'own') ownCount += 1;
    }
    return { stationId: station.id, stationName: station.name, cells, ownCount };
  });
}

/** The all-stations default for each size. A size with no default has source 'none'. */
export function defaultCells(rules: readonly PricingRule[], sizes: readonly PricingSizeOption[]): PriceCell[] {
  return sizes.map(({ size }) => {
    const rule = ruleInEffect(rules, null, size);
    return { size, source: rule ? 'default' : 'none', rule };
  });
}

/** How many stations take their price for this size from the default. Stopping the default would remove the size there. */
export function stationsUsingDefault(rows: readonly MatrixRow[], size: string): number {
  return rows.filter((row) => row.cells[size]?.source === 'default').length;
}

export function countRows(rows: readonly MatrixRow[]): RowCounts {
  const custom = rows.filter((row) => row.ownCount > 0).length;
  return { all: rows.length, custom, defaults: rows.length - custom };
}

export function filterRows(rows: readonly MatrixRow[], filter: RowFilter, query: string): MatrixRow[] {
  const needle = query.trim().toLowerCase();
  return rows.filter((row) => {
    if (filter === 'custom' && row.ownCount === 0) return false;
    if (filter === 'defaults' && row.ownCount > 0) return false;
    return needle === '' || row.stationName.toLowerCase().includes(needle);
  });
}

/** The booking price: multiply first, divide once, round half up. The same rule as the server. */
export function baseAmountPaise(pricePerHourPaise: number, minutes: number): number {
  return Math.round((pricePerHourPaise * minutes) / 60);
}

/** The overtime charge: multiply first, divide once, round up to a whole paisa. The same rule as the server. */
export function overtimePaise(pricePerHourPaise: number, minutes: number): number {
  return Math.ceil((pricePerHourPaise * minutes) / 60);
}

export interface QuoteLine {
  minutes: number;
  paise: number;
}

const QUOTE_MINUTES: readonly number[] = [30, 60, 120, 240, 1440];

/** What a customer pays for a few useful booking lengths, always including the shortest and longest allowed. */
export function quoteLines(pricePerHourPaise: number, minMinutes: number, maxMinutes: number): QuoteLine[] {
  const picked = QUOTE_MINUTES.filter((minutes) => minutes >= minMinutes && minutes <= maxMinutes);
  const all = [...new Set([minMinutes, ...picked, maxMinutes])].sort((a, b) => a - b);
  return all.map((minutes) => ({ minutes, paise: baseAmountPaise(pricePerHourPaise, minutes) }));
}

export const MIN_BOOKING_MINUTES = 30;
export const MAX_BOOKING_MINUTES = 10080;
export const MAX_PRICE_PAISE = 1_000_000;

export type RupeesParse = { ok: true; paise: number } | { ok: false; error: string };
export type MinutesParse = { ok: true; minutes: number } | { ok: false; error: string };

/** Reads rupees typed by a person (at most 2 decimals) into whole paise, with no floating-point rounding. */
export function parseRupees(input: string): RupeesParse {
  const text = input.trim().replace(/^₹\s*/, '');
  if (text === '') return { ok: false, error: 'Enter a price per hour' };
  const match = /^(\d{1,5})(?:\.(\d{1,2}))?$/.exec(text);
  if (!match) return { ok: false, error: 'Use rupees with at most 2 decimals, for example 40 or 40.50' };
  const wholePart = match[1] ?? '0';
  const fractionPart = (match[2] ?? '').padEnd(2, '0');
  const paise = Number(wholePart) * 100 + Number(fractionPart);
  if (paise < 1) return { ok: false, error: 'The price must be above ₹0' };
  if (paise > MAX_PRICE_PAISE) return { ok: false, error: 'The price cannot be above ₹10,000 per hour' };
  return { ok: true, paise };
}

/** Reads a booking length in whole minutes. `label` names the field in the error message. */
export function parseMinutes(input: string, label: string): MinutesParse {
  const text = input.trim();
  if (!/^\d+$/.test(text)) return { ok: false, error: `${label} must be a whole number of minutes` };
  const minutes = Number(text);
  if (minutes < MIN_BOOKING_MINUTES || minutes > MAX_BOOKING_MINUTES) {
    return { ok: false, error: `${label} must be between ${MIN_BOOKING_MINUTES} and ${MAX_BOOKING_MINUTES} minutes` };
  }
  return { ok: true, minutes };
}

/** A price per hour for display: whole rupees show no decimals, anything else shows two. Integer maths only. */
export function formatPrice(paise: number): string {
  const rupees = Math.floor(paise / 100);
  const rest = paise % 100;
  const grouped = rupees.toLocaleString('en-IN');
  return rest === 0 ? `₹${grouped}` : `₹${grouped}.${String(rest).padStart(2, '0')}`;
}
