import { COLORS } from '@/utils/constants';

// Chart colours. Six slots in a fixed order (see --c-viz-1 to -6 in styles/theme.css), plus grey for everything past six.
// A slot is never reused for a different series: the seventh series is grey "Other".

export const SERIES_COLORS = [COLORS.viz1, COLORS.viz2, COLORS.viz3, COLORS.viz4, COLORS.viz5, COLORS.viz6] as const;

export function seriesColor(index: number): string {
  return SERIES_COLORS[index] ?? COLORS.textFaint;
}

// Colour follows the thing, not its rank: "large" is the same colour in every chart, whatever else is on screen.
const SIZE_COLORS: Record<string, string> = { small: COLORS.viz1, medium: COLORS.viz2, large: COLORS.viz3, phone: COLORS.viz4 };
const METHOD_COLORS: Record<string, string> = { upi: COLORS.viz1, card: COLORS.viz2, netbanking: COLORS.viz3, wallet: COLORS.viz4 };

export function sizeColor(size: string): string {
  return SIZE_COLORS[size] ?? COLORS.textFaint;
}

export function methodColor(method: string): string {
  return METHOD_COLORS[method] ?? COLORS.textFaint;
}
