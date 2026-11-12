import type { TicketPriority } from '../types/support.types';

export type StatusTab = 'active' | 'open' | 'in_progress' | 'resolved' | 'closed' | 'all';
export type PriorityFilter = 'all' | TicketPriority;
export type AssignmentFilter = 'any' | 'none';

export interface SupportFilters {
  tab: StatusTab;
  priority: PriorityFilter;
  assignment: AssignmentFilter;
  search: string;
}

export const EMPTY_SUPPORT_FILTERS: SupportFilters = { tab: 'active', priority: 'all', assignment: 'any', search: '' };

const SEARCH_MAX_LENGTH = 100;

// The query string for the ticket list. Work still to do is sorted most urgent first; finished work, newest first.
export function buildTicketQuery(filters: SupportFilters, page: number, pageSize: number): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.tab === 'active') params.set('active', 'true');
  else if (filters.tab !== 'all') params.set('status', filters.tab);
  if (filters.priority !== 'all') params.set('priority', filters.priority);
  if (filters.assignment === 'none') params.set('unassigned', 'true');
  const search = filters.search.trim().slice(0, SEARCH_MAX_LENGTH);
  if (search !== '') params.set('q', search);
  params.set('sort', filters.tab === 'active' || filters.tab === 'open' || filters.tab === 'in_progress' ? 'urgency' : 'newest');
  params.set('limit', String(pageSize));
  params.set('offset', String(page * pageSize));
  return params;
}

/** True when priority, assignment or search narrows the list. The tab alone does not count. */
export function hasActiveFilters(filters: SupportFilters): boolean {
  return filters.priority !== 'all' || filters.assignment !== 'any' || filters.search.trim() !== '';
}

/** True when nothing differs from the page as it first opens. */
export function isDefaultView(filters: SupportFilters): boolean {
  return filters.tab === EMPTY_SUPPORT_FILTERS.tab && !hasActiveFilters(filters);
}

const EMPTY_BY_TAB: Record<StatusTab, { title: string; description: string }> = {
  active: { title: 'Nothing waiting', description: 'Every ticket has been resolved or closed.' },
  open: { title: 'No open tickets', description: 'New customer reports appear here.' },
  in_progress: { title: 'Nothing in progress', description: 'Tickets someone has started appear here.' },
  resolved: { title: 'No resolved tickets yet', description: 'Tickets marked resolved appear here.' },
  closed: { title: 'No closed tickets yet', description: 'Tickets that were closed appear here.' },
  all: { title: 'No support tickets yet', description: 'Tickets customers raise from the app appear here.' },
};

export function emptyMessage(filters: SupportFilters): { title: string; description: string } {
  if (hasActiveFilters(filters)) return { title: 'No matching tickets', description: 'Try different words, or clear the filters.' };
  return EMPTY_BY_TAB[filters.tab];
}
