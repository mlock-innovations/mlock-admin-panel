import type { BreakdownResponse, CustomersResponse, MoneyFlow, RevenueDimension, SummaryResponse } from '../types/report.types';
import { buildReportQuery, type ReportFilters } from '../lib/report-query';
import type { ReportSection } from '../lib/report-sections';

const ENDPOINT = '/api/admin/revenue/report';

async function get<T>(query: string): Promise<T> {
  const res = await fetch(`${ENDPOINT}?${query}`);
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

function part<T>(section: ReportSection, filters: ReportFilters, by?: RevenueDimension): Promise<T> {
  return get<T>(buildReportQuery(section, filters, by ? { by } : {}));
}

export const fetchSummary = (filters: ReportFilters): Promise<SummaryResponse> => part('summary', filters);
export const fetchBreakdown = (filters: ReportFilters, by: RevenueDimension): Promise<BreakdownResponse> => part('breakdown', filters, by);
export const fetchCustomers = (filters: ReportFilters): Promise<CustomersResponse> => part('customers', filters);
export const fetchMoneyFlow = (filters: ReportFilters): Promise<MoneyFlow> => part('money-flow', filters);

/** A link that downloads one slice as a CSV file. The sign-in cookie travels with it. */
export function exportHref(filters: ReportFilters, by: RevenueDimension): string {
  return `${ENDPOINT}?${buildReportQuery('export', filters, { by })}`;
}
