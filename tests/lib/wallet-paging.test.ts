import { describe, expect, it } from 'vitest';
import {
  WALLET_MAX_PAGE_SIZE,
  WALLET_PAGE_SIZE,
  buildPageQuery,
} from '../../features/wallet/lib/wallet-paging';

describe('page size constants', () => {
  it('asks for 50 at a time, never more than the allowed maximum', () => {
    expect(WALLET_PAGE_SIZE).toBe(50);
    expect(WALLET_MAX_PAGE_SIZE).toBe(100);
    expect(WALLET_PAGE_SIZE).toBeLessThanOrEqual(WALLET_MAX_PAGE_SIZE);
  });
});

describe('buildPageQuery', () => {
  it('forwards a valid limit and offset', () => {
    expect(buildPageQuery('50', '100')).toBe('?limit=50&offset=100');
  });

  it('forwards only the one that is valid', () => {
    expect(buildPageQuery('50', null)).toBe('?limit=50');
    expect(buildPageQuery(null, '20')).toBe('?offset=20');
  });

  it('accepts offset 0 and the largest allowed limit', () => {
    expect(buildPageQuery('100', '0')).toBe('?limit=100&offset=0');
  });

  it('returns nothing when neither is given', () => {
    expect(buildPageQuery(null, null)).toBe('');
  });

  it.each(['0', '101', '-5', '1.5', 'abc', '', ' 5', '5 ', '1e2'])('drops the limit "%s"', (limit) => {
    expect(buildPageQuery(limit, null)).toBe('');
  });

  it.each(['-1', '1.5', 'abc', '', ' 5', '1e2'])('drops the offset "%s"', (offset) => {
    expect(buildPageQuery(null, offset)).toBe('');
  });

  it('drops an offset too large to be a safe number', () => {
    expect(buildPageQuery(null, '9'.repeat(30))).toBe('');
  });

  it('keeps a valid value when the other one is bad', () => {
    expect(buildPageQuery('50', 'abc')).toBe('?limit=50');
    expect(buildPageQuery('abc', '40')).toBe('?offset=40');
  });
});
