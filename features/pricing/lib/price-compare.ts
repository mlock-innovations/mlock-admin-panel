import type { PriceFormValue } from './price-form';
import { baseAmountPaise } from './pricing-matrix';

/** Booking lengths shown side by side, in minutes. */
export const COMPARISON_MINUTES: readonly number[] = [30, 60, 120, 240, 1440];

export interface ComparisonRow {
  minutes: number;
  /** What a customer pays for this length, per size. Null when the size is blank, invalid, or does not allow this length. */
  paise: Readonly<Record<string, number | null>>;
}

/** The live "what a customer pays" table: each standard length priced for every size, with the server's rounding. */
export function comparisonRows(values: Readonly<Record<string, PriceFormValue | null>>, sizes: readonly string[]): ComparisonRow[] {
  return COMPARISON_MINUTES.map((minutes) => {
    const paise: Record<string, number | null> = {};
    for (const size of sizes) {
      const value = values[size];
      paise[size] =
        value && minutes >= value.minDurationMinutes && minutes <= value.maxDurationMinutes
          ? baseAmountPaise(value.pricePerHourPaise, minutes)
          : null;
    }
    return { minutes, paise };
  });
}
