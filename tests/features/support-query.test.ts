import { describe, expect, it } from 'vitest';
import { EMPTY_SUPPORT_FILTERS, buildTicketQuery, emptyMessage, hasActiveFilters, isDefaultView, type SupportFilters } from '@/features/support/lib/support-query';

const entries = (filters: SupportFilters, page = 0, size = 20): Record<string, string> => Object.fromEntries(buildTicketQuery(filters, page, size));

describe('buildTicketQuery', () => {
  it('asks for active tickets, most urgent first, by default', () => {
    expect(entries(EMPTY_SUPPORT_FILTERS)).toEqual({ active: 'true', sort: 'urgency', limit: '20', offset: '0' });
  });

  it('asks for one status, newest first, on the resolved and closed tabs, and pages by offset', () => {
    expect(entries({ ...EMPTY_SUPPORT_FILTERS, tab: 'resolved' }, 2)).toEqual({ status: 'resolved', sort: 'newest', limit: '20', offset: '40' });
    expect(entries({ ...EMPTY_SUPPORT_FILTERS, tab: 'closed' }).sort).toBe('newest');
  });

  it('sends no status for All, and sorts open and in-progress by urgency', () => {
    expect(entries({ ...EMPTY_SUPPORT_FILTERS, tab: 'all' })).toEqual({ sort: 'newest', limit: '20', offset: '0' });
    expect(entries({ ...EMPTY_SUPPORT_FILTERS, tab: 'in_progress' })).toMatchObject({ status: 'in_progress', sort: 'urgency' });
  });

  it('adds priority, unassigned and a trimmed search only when they are set', () => {
    const filters: SupportFilters = { tab: 'open', priority: 'urgent', assignment: 'none', search: '  refund  ' };
    expect(entries(filters, 1)).toEqual({ status: 'open', priority: 'urgent', unassigned: 'true', q: 'refund', sort: 'urgency', limit: '20', offset: '20' });
    expect(entries({ ...EMPTY_SUPPORT_FILTERS, search: '   ' }).q).toBeUndefined();
  });

  it('cuts a very long search to 100 characters', () => {
    expect(entries({ ...EMPTY_SUPPORT_FILTERS, search: 'a'.repeat(300) }).q).toHaveLength(100);
  });
});

describe('filter state', () => {
  it('tells the default view from a changed one', () => {
    expect(isDefaultView(EMPTY_SUPPORT_FILTERS)).toBe(true);
    expect(isDefaultView({ ...EMPTY_SUPPORT_FILTERS, tab: 'all' })).toBe(false);
    expect(isDefaultView({ ...EMPTY_SUPPORT_FILTERS, search: 'x' })).toBe(false);
  });

  it('counts priority, assignment and search as filters, but not the tab', () => {
    expect(hasActiveFilters(EMPTY_SUPPORT_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_SUPPORT_FILTERS, tab: 'resolved' })).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_SUPPORT_FILTERS, priority: 'high' })).toBe(true);
    expect(hasActiveFilters({ ...EMPTY_SUPPORT_FILTERS, assignment: 'none' })).toBe(true);
    expect(hasActiveFilters({ ...EMPTY_SUPPORT_FILTERS, search: 'x' })).toBe(true);
  });
});

describe('emptyMessage', () => {
  it('says nothing matched when a filter is on', () => {
    expect(emptyMessage({ ...EMPTY_SUPPORT_FILTERS, search: 'zzz' }).title).toBe('No matching tickets');
  });

  it('is calm about an empty active queue and honest about an empty system', () => {
    expect(emptyMessage(EMPTY_SUPPORT_FILTERS).title).toBe('Nothing waiting');
    expect(emptyMessage({ ...EMPTY_SUPPORT_FILTERS, tab: 'all' }).title).toBe('No support tickets yet');
  });
});
