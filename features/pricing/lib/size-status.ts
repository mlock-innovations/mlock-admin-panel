import type { Tone } from '@/components/shared/tone';

export type SizeSource = 'own' | 'default' | 'none';

/** Where a size's price at one place comes from. Looking at the defaults themselves, there is nothing to fall back to. */
export function sizeSource(hasOwn: boolean, hasDefault: boolean, isDefaultScope: boolean): SizeSource {
  if (hasOwn) return 'own';
  if (!isDefaultScope && hasDefault) return 'default';
  return 'none';
}

/** The tag shown for a size: its tone and plain wording. */
export function sourceTag(source: SizeSource, isDefaultScope: boolean): { tone: Tone; label: string } {
  if (source === 'own') return isDefaultScope ? { tone: 'info', label: 'Default price' } : { tone: 'warning', label: 'Own price' };
  if (source === 'default') return { tone: 'neutral', label: 'Uses default' };
  return { tone: 'danger', label: 'Not sold' };
}
