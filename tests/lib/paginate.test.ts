import { describe, it, expect } from 'vitest';
import { paginate } from '@/lib/paginate';

const list = Array.from({ length: 35 }, (_, i) => i + 1);

describe('paginate', () => {
  it('returns the first page', () => {
    const p = paginate(list, 1, 20);
    expect(p.items).toHaveLength(20);
    expect([p.page, p.pageCount, p.total, p.from, p.to]).toEqual([1, 2, 35, 1, 20]);
  });
  it('returns the last partial page', () => {
    const p = paginate(list, 2, 20);
    expect(p.items).toHaveLength(15);
    expect([p.from, p.to]).toEqual([21, 35]);
  });
  it('corrects a page number that is too high', () => {
    expect(paginate(list, 99, 20).page).toBe(2);
  });
  it('corrects a page number below 1', () => {
    expect(paginate(list, 0, 20).page).toBe(1);
    expect(paginate(list, -3, 20).page).toBe(1);
  });
  it('handles an empty list', () => {
    const p = paginate([], 1, 20);
    expect(p.items).toEqual([]);
    expect([p.page, p.pageCount, p.total, p.from, p.to]).toEqual([1, 1, 0, 0, 0]);
  });
  it('treats a page size below 1 as 1', () => {
    const p = paginate(list, 1, 0);
    expect(p.items).toEqual([1]);
    expect(p.pageCount).toBe(35);
  });
  it('treats a page that is not a number as page 1', () => {
    expect(paginate(list, Number.NaN, 20).page).toBe(1);
  });
});
