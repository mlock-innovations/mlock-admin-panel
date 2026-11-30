import { describe, expect, it } from 'vitest';
import { buildRefundsQuery } from '../../features/refunds/lib/refunds-query';

const NONE = { status: '', fromDate: '', toDate: '' };

describe('buildRefundsQuery', () => {
  it('asks only for the first page when there are no filters', () => {
    expect(buildRefundsQuery(NONE, 0, 20)).toBe('limit=20&offset=0');
  });

  it('adds every filter that is set, in a fixed order, before the paging', () => {
    expect(buildRefundsQuery({ status: 'failed', fromDate: '2026-10-01', toDate: '2026-10-14' }, 0, 20)).toBe(
      'status=failed&fromDate=2026-10-01&toDate=2026-10-14&limit=20&offset=0',
    );
  });

  it('turns a zero-based page into an offset', () => {
    expect(buildRefundsQuery(NONE, 2, 20)).toBe('limit=20&offset=40');
    expect(buildRefundsQuery(NONE, 1, 8)).toBe('limit=8&offset=8');
  });

  it('leaves out empty and whitespace-only filters', () => {
    expect(buildRefundsQuery({ status: '  ', fromDate: '', toDate: ' ' }, 0, 20)).toBe('limit=20&offset=0');
  });

  it('never goes below the first page', () => {
    expect(buildRefundsQuery(NONE, -3, 20)).toBe('limit=20&offset=0');
  });

  it('never asks for a page size below 1', () => {
    expect(buildRefundsQuery(NONE, 0, 0)).toBe('limit=1&offset=0');
  });

  it('does not start with a question mark', () => {
    expect(buildRefundsQuery(NONE, 0, 20).startsWith('?')).toBe(false);
  });
});
