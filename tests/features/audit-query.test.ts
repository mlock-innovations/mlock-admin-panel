import { describe, expect, it } from 'vitest';
import { EMPTY_AUDIT_FILTERS, buildAuditQuery, buildRelatedQuery } from '@/features/audit/lib/audit-query';

const NOW = new Date(2026, 9, 25, 13, 30, 0);
const get = (query: string, key: string): string | null => new URLSearchParams(query).get(key);

describe('buildAuditQuery', () => {
  it('leaves empty filters out and counts pages from 0', () => {
    expect(buildAuditQuery(EMPTY_AUDIT_FILTERS, 0, 20, NOW)).toBe('limit=20&offset=0');
  });

  it('sends the record types of the chosen group', () => {
    const types = get(buildAuditQuery({ ...EMPTY_AUDIT_FILTERS, group: 'money' }, 0, 20, NOW), 'entityTypes')?.split(',');
    expect(types).toContain('refund');
    expect(types).toContain('wallet');
    expect(types).not.toContain('station');
  });

  it('sends the search text and the actions whose label matches it', () => {
    const query = buildAuditQuery({ ...EMPTY_AUDIT_FILTERS, search: 'price' }, 0, 20, NOW);
    expect(get(query, 'q')).toBe('price');
    expect(get(query, 'searchActions')?.split(',').sort()).toEqual(['CREATE_PRICING_RULE', 'UPDATE_PRICING_RULE']);
  });

  it('sends no action list when no label matches', () => {
    const query = buildAuditQuery({ ...EMPTY_AUDIT_FILTERS, search: 'zebra' }, 0, 20, NOW);
    expect(get(query, 'q')).toBe('zebra');
    expect(get(query, 'searchActions')).toBeNull();
  });

  it('trims the search text, leaves out a blank one and caps it at 100 characters', () => {
    expect(get(buildAuditQuery({ ...EMPTY_AUDIT_FILTERS, search: '  refund ' }, 0, 20, NOW), 'q')).toBe('refund');
    expect(get(buildAuditQuery({ ...EMPTY_AUDIT_FILTERS, search: '   ' }, 0, 20, NOW), 'q')).toBeNull();
    expect(get(buildAuditQuery({ ...EMPTY_AUDIT_FILTERS, search: 'x'.repeat(150) }, 0, 20, NOW), 'q')).toHaveLength(100);
  });

  it('sends the start of the chosen date range', () => {
    expect(get(buildAuditQuery({ ...EMPTY_AUDIT_FILTERS, range: '7d' }, 0, 20, NOW), 'from')).toBe(new Date(NOW.getTime() - 7 * 86_400_000).toISOString());
    expect(get(buildAuditQuery(EMPTY_AUDIT_FILTERS, 0, 20, NOW), 'from')).toBeNull();
  });

  it('works out the offset from the page and never sends a negative one', () => {
    expect(get(buildAuditQuery(EMPTY_AUDIT_FILTERS, 2, 20, NOW), 'offset')).toBe('40');
    expect(get(buildAuditQuery(EMPTY_AUDIT_FILTERS, -3, 20, NOW), 'offset')).toBe('0');
  });
});

describe('buildRelatedQuery', () => {
  it('asks for the actions on one record or by one admin', () => {
    expect(buildRelatedQuery({ entityId: 'abc' }, 11)).toBe('entityId=abc&limit=11&offset=0');
    expect(buildRelatedQuery({ adminId: 'def' }, 6)).toBe('adminId=def&limit=6&offset=0');
  });
});
