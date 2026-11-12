import { describe, expect, it } from 'vitest';
import { buildUsersQuery } from '../../features/users/lib/users-query';
import type { UserFilters } from '../../features/users/types/user.types';

interface FilterOverrides {
  search?: string;
  status?: string;
  segment?: string;
}

function query(overrides: FilterOverrides, page: number, pageSize: number, sort?: string): string {
  const filters: UserFilters = { search: overrides.search ?? '', status: overrides.status ?? '', segment: overrides.segment ?? '' };
  return buildUsersQuery(filters, page, pageSize, sort).toString();
}

describe('buildUsersQuery', () => {
  it('asks for the first page when nothing is filtered', () => {
    expect(query({}, 0, 8)).toBe('limit=8&offset=0');
  });

  it('turns the page number into an offset', () => {
    expect(query({}, 2, 8)).toBe('limit=8&offset=16');
  });

  it('sends the search text', () => {
    expect(query({ search: 'ab c' }, 0, 8)).toBe('search=ab+c&limit=8&offset=0');
  });

  it('maps the status chips to isActive', () => {
    expect(query({ status: 'active' }, 0, 8)).toBe('isActive=true&limit=8&offset=0');
    expect(query({ status: 'suspended' }, 0, 8)).toBe('isActive=false&limit=8&offset=0');
  });

  it('sends nothing for an empty or unknown status', () => {
    expect(query({ status: '' }, 0, 8)).toBe('limit=8&offset=0');
    expect(query({ status: 'weird' }, 0, 8)).toBe('limit=8&offset=0');
  });

  it('sends the segment', () => {
    expect(query({ segment: 'has_wallet_balance' }, 0, 8)).toBe('segment=has_wallet_balance&limit=8&offset=0');
  });

  it('keeps today\'s exact request when every filter is set and no sort is given', () => {
    expect(query({ search: 'x', status: 'active', segment: 'no_name' }, 1, 8)).toBe(
      'search=x&isActive=true&segment=no_name&limit=8&offset=8',
    );
  });

  it('sends the sort when one is given', () => {
    expect(query({}, 0, 8, 'recent_wallet_activity')).toBe('sort=recent_wallet_activity&limit=8&offset=0');
  });

  it('sends nothing for an empty sort', () => {
    expect(query({}, 0, 8, '')).toBe('limit=8&offset=0');
  });

  it('puts the sort after the filters and before the paging', () => {
    expect(query({ search: 'x', segment: 'no_name' }, 1, 8, 'newest')).toBe('search=x&segment=no_name&sort=newest&limit=8&offset=8');
  });
});
