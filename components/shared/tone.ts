import { COLORS } from '@/utils/constants';

// The five meanings a colour can carry in the panel. Components ask for a tone, never for a hex value.
export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

export const TONE_COLOR: Record<Tone, string> = {
  neutral: COLORS.textFaint,
  success: COLORS.success,
  warning: COLORS.warning,
  danger: COLORS.danger,
  info: COLORS.accent,
};

// Text and icon colour for a tone. A neutral tone reads as calm grey text.
export const TONE_TEXT: Record<Tone, string> = {
  neutral: COLORS.textMuted,
  success: COLORS.success,
  warning: COLORS.warning,
  danger: COLORS.danger,
  info: COLORS.accent,
};

function soft(colour: string): string {
  return `color-mix(in srgb, ${colour} 14%, transparent)`;
}

// A pale background tinted with the tone, for tags and icon tiles.
export const TONE_SOFT_BG: Record<Tone, string> = {
  neutral: soft(COLORS.textMuted),
  success: soft(COLORS.success),
  warning: soft(COLORS.warning),
  danger: soft(COLORS.danger),
  info: soft(COLORS.accent),
};
