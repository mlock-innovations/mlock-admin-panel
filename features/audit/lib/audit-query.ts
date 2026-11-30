import { actionsMatching } from './audit-display';
import { rangeStart, typesForGroup } from './audit-filters';

export type AuditFilters = { group: string; range: string; search: string };

export const EMPTY_AUDIT_FILTERS: AuditFilters = { group: '', range: '', search: '' };

const SEARCH_MAX_LENGTH = 100;

// The query string for the audit log route. Empty filters are left out. Pages count from 0.
// `now` is only a parameter so the date ranges can be tested.
export function buildAuditQuery(filters: AuditFilters, page: number, pageSize: number, now: Date = new Date()): string {
  const params = new URLSearchParams();
  const types = typesForGroup(filters.group);
  if (types.length > 0) params.set('entityTypes', types.join(','));
  const search = filters.search.trim().slice(0, SEARCH_MAX_LENGTH);
  if (search !== '') {
    params.set('q', search);
    const actions = actionsMatching(search);
    if (actions.length > 0) params.set('searchActions', actions.join(','));
  }
  const from = rangeStart(filters.range, now);
  if (from) params.set('from', from.toISOString());
  params.set('limit', String(pageSize));
  params.set('offset', String(Math.max(0, page) * pageSize));
  return params.toString();
}

export type AuditRelatedFilter = { entityId?: string; adminId?: string };

// The query for "other actions on this record" and "other actions by this admin" in the side panel.
export function buildRelatedQuery(related: AuditRelatedFilter, limit: number): string {
  const params = new URLSearchParams();
  if (related.entityId) params.set('entityId', related.entityId);
  if (related.adminId) params.set('adminId', related.adminId);
  params.set('limit', String(limit));
  params.set('offset', '0');
  return params.toString();
}
