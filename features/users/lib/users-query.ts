import type { UserFilters } from '../types/user.types';

// The query string for the users list request. `page` counts from 0.
// `sort` is optional: empty means "leave it to the server", which is newest customers first.
export function buildUsersQuery(filters: UserFilters, page: number, pageSize: number, sort = ''): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.search) params.set('search', filters.search);
  if (filters.status === 'active') params.set('isActive', 'true');
  if (filters.status === 'suspended') params.set('isActive', 'false');
  if (filters.segment) params.set('segment', filters.segment);
  if (sort) params.set('sort', sort);
  params.set('limit', String(pageSize));
  params.set('offset', String(page * pageSize));
  return params;
}
