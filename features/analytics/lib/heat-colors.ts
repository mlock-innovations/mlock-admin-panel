import { COLORS } from '@/utils/constants';

function mix(percent: number): string {
  return `color-mix(in srgb, ${COLORS.accent} ${percent}%, transparent)`;
}

// Five shades for the booking calendar: none, then four steps of the accent colour.
export const HEAT_COLORS = [COLORS.bgSunken, mix(22), mix(42), mix(68), COLORS.accent] as const;
