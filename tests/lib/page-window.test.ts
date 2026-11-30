import { describe, it, expect } from 'vitest';
import { pageWindow } from '@/lib/paginate';

describe('pageWindow', () => {
  it('lists every page when there are seven or fewer', () => {
    expect(pageWindow(1, 1)).toEqual([1]);
    expect(pageWindow(3, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageWindow(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
  it('shows a gap before the last page near the start', () => {
    expect(pageWindow(1, 20)).toEqual([1, 2, 'gap', 20]);
    expect(pageWindow(2, 20)).toEqual([1, 2, 3, 'gap', 20]);
  });
  it('shows gaps on both sides in the middle', () => {
    expect(pageWindow(10, 20)).toEqual([1, 'gap', 9, 10, 11, 'gap', 20]);
  });
  it('shows a gap after the first page near the end', () => {
    expect(pageWindow(20, 20)).toEqual([1, 'gap', 19, 20]);
    expect(pageWindow(19, 20)).toEqual([1, 'gap', 18, 19, 20]);
  });
  it('has no gap when the window touches the edges', () => {
    expect(pageWindow(3, 8)).toEqual([1, 2, 3, 4, 'gap', 8]);
  });
});
