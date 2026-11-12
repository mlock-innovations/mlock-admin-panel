import { describe, expect, it } from 'vitest';
import { sizeSource, sourceTag } from '@/features/pricing/lib/size-status';

describe('sizeSource', () => {
  it('says own when the place has its own price', () => {
    expect(sizeSource(true, true, false)).toBe('own');
  });

  it('says default when a station has no own price but a default exists', () => {
    expect(sizeSource(false, true, false)).toBe('default');
  });

  it('says none when no price applies', () => {
    expect(sizeSource(false, false, false)).toBe('none');
  });

  it('never falls back to a default when looking at the defaults themselves', () => {
    expect(sizeSource(false, true, true)).toBe('none');
    expect(sizeSource(true, true, true)).toBe('own');
  });
});

describe('sourceTag', () => {
  it('names each state with a tone', () => {
    expect(sourceTag('own', false)).toEqual({ tone: 'warning', label: 'Own price' });
    expect(sourceTag('own', true)).toEqual({ tone: 'info', label: 'Default price' });
    expect(sourceTag('default', false)).toEqual({ tone: 'neutral', label: 'Uses default' });
    expect(sourceTag('none', false)).toEqual({ tone: 'danger', label: 'Not sold' });
  });
});
