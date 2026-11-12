import type { PriceTarget, PricingRule } from '../types/pricing.types';
import { formatPrice, parseMinutes, parseRupees, ruleInEffect } from './pricing-matrix';

export interface PriceFormInput {
  price: string;
  min: string;
  max: string;
}

export interface PriceFormValue {
  pricePerHourPaise: number;
  minDurationMinutes: number;
  maxDurationMinutes: number;
}

export interface PriceFormErrors {
  price?: string;
  min?: string;
  max?: string;
}

export type PriceFormResult = { ok: true; value: PriceFormValue } | { ok: false; errors: PriceFormErrors };

const DEFAULT_MIN_MINUTES = 30;
const DEFAULT_MAX_MINUTES = 1440;

/** Paise as the text an admin would type: whole rupees plainly, anything else with two decimals. */
export function paiseToInput(paise: number): string {
  const whole = Math.floor(paise / 100);
  const rest = paise % 100;
  return rest === 0 ? String(whole) : `${whole}.${String(rest).padStart(2, '0')}`;
}

/** What the form shows when it opens: the price being edited, else the default to start from, else blank. */
export function initialForm(rules: readonly PricingRule[], target: PriceTarget): PriceFormInput {
  const source = ruleInEffect(rules, target.stationId, target.size) ?? ruleInEffect(rules, null, target.size);
  if (!source) return { price: '', min: String(DEFAULT_MIN_MINUTES), max: String(DEFAULT_MAX_MINUTES) };
  return {
    price: paiseToInput(source.pricePerHourPaise),
    min: String(source.minDurationMinutes),
    max: String(source.maxDurationMinutes),
  };
}

/** Checks every field and either returns the values to save or a message for each bad field. */
export function validatePriceForm(input: PriceFormInput): PriceFormResult {
  const price = parseRupees(input.price);
  const min = parseMinutes(input.min, 'Minimum');
  const max = parseMinutes(input.max, 'Maximum');
  const errors: PriceFormErrors = {};
  if (!price.ok) errors.price = price.error;
  if (!min.ok) errors.min = min.error;
  if (!max.ok) errors.max = max.error;
  else if (min.ok && max.minutes <= min.minutes) errors.max = 'Maximum must be longer than the minimum';

  if (price.ok && min.ok && max.ok && max.minutes > min.minutes) {
    return { ok: true, value: { pricePerHourPaise: price.paise, minDurationMinutes: min.minutes, maxDurationMinutes: max.minutes } };
  }
  return { ok: false, errors };
}

/** True when the form holds exactly what the rule already has, so there is nothing to save. */
export function matchesRule(rule: PricingRule, value: PriceFormValue): boolean {
  return (
    rule.pricePerHourPaise === value.pricePerHourPaise &&
    rule.minDurationMinutes === value.minDurationMinutes &&
    rule.maxDurationMinutes === value.maxDurationMinutes
  );
}

/** The slide-over's title and the line under it. */
export function describeTarget(rules: readonly PricingRule[], target: PriceTarget, sizeLabel: string): { title: string; subtitle: string } {
  if (target.stationId === null) {
    return { title: `${sizeLabel}, default price`, subtitle: 'Used at every station that has no price of its own.' };
  }
  const title = `${sizeLabel} at ${target.stationName ?? 'this station'}`;
  if (ruleInEffect(rules, target.stationId, target.size)) return { title, subtitle: 'This station has its own price.' };
  const fallback = ruleInEffect(rules, null, target.size);
  if (fallback) {
    return { title, subtitle: `Uses the default price of ${formatPrice(fallback.pricePerHourPaise)} per hour. Saving creates a price for this station only.` };
  }
  return { title, subtitle: 'No price yet, so customers cannot book this size here.' };
}
