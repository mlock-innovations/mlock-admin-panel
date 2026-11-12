import type { PricingRule, PricingSizeOption, PricingStation } from '../types/pricing.types';
import { buildMatrix, defaultCells, formatPrice, type PriceCell } from './pricing-matrix';

export interface PricingSummary {
  /** Cheapest and dearest default price per hour, in paise. Null when no size has a default. */
  lowestPaise: number | null;
  highestPaise: number | null;
  sizeCount: number;
  sizesWithDefault: number;
  stationCount: number;
  stationsWithOwn: number;
  stationsOnDefault: number;
  /** How many prices exist at station level, across all stations and sizes. */
  ownPriceCount: number;
  /** Station and size combinations that customers cannot book because no price applies. */
  unsoldCount: number;
}

/** The numbers behind the stat strip, all worked out from the rules and stations already on screen. */
export function summarizePricing(rules: readonly PricingRule[], stations: readonly PricingStation[], sizes: readonly PricingSizeOption[]): PricingSummary {
  const rows = buildMatrix(rules, stations, sizes);
  const defaultPrices = defaultCells(rules, sizes).flatMap((cell) => (cell.rule ? [cell.rule.pricePerHourPaise] : []));
  let ownPriceCount = 0;
  let unsoldCount = 0;
  for (const row of rows) {
    ownPriceCount += row.ownCount;
    for (const cell of Object.values(row.cells)) {
      if (cell.source === 'none') unsoldCount += 1;
    }
  }
  const stationsWithOwn = rows.filter((row) => row.ownCount > 0).length;
  return {
    lowestPaise: defaultPrices.length > 0 ? Math.min(...defaultPrices) : null,
    highestPaise: defaultPrices.length > 0 ? Math.max(...defaultPrices) : null,
    sizeCount: sizes.length,
    sizesWithDefault: defaultPrices.length,
    stationCount: rows.length,
    stationsWithOwn,
    stationsOnDefault: rows.length - stationsWithOwn,
    ownPriceCount,
    unsoldCount,
  };
}

/** How far a station's own price is from the default, in paise. Null when the cell is not an own price or there is no default. */
export function priceDifference(cell: PriceCell, defaultRule: PricingRule | null): number | null {
  if (cell.source !== 'own' || !cell.rule || !defaultRule) return null;
  return cell.rule.pricePerHourPaise - defaultRule.pricePerHourPaise;
}

/** A signed rupee amount for a tag, for example +₹30 or −₹10.50. */
export function formatDifference(paise: number): string {
  return `${paise < 0 ? '−' : '+'}${formatPrice(Math.abs(paise))}`;
}
