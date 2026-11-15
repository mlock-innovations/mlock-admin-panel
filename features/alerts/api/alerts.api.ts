import { parseAlertSummary, type AlertSummary } from '../lib/alert-summary';
import { buildAlertsQuery, type AlertsQueryFilters } from '../lib/alerts-query';
import type { AlertDetail, AlertItem } from '../types/alert.types';

interface ErrorBody {
  error?: string;
}

async function requestJson(url: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(url, init);
  if (res.status === 401) {
    window.location.href = '/login';
    throw new Error('Unauthenticated');
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as ErrorBody;
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<unknown>;
}

export interface AlertListPage {
  rows: AlertItem[];
  total: number;
}

export async function fetchAlertList(filters: AlertsQueryFilters, page: number, pageSize: number): Promise<AlertListPage> {
  const body = (await requestJson(`/api/admin/alerts?${buildAlertsQuery(filters, page, pageSize)}`)) as { data?: AlertItem[]; total?: number };
  return {
    rows: Array.isArray(body.data) ? body.data : [],
    total: typeof body.total === 'number' ? body.total : 0,
  };
}

export async function fetchAlertSummary(): Promise<AlertSummary> {
  const body = (await requestJson('/api/admin/alerts/summary')) as { data?: unknown };
  return parseAlertSummary(body.data);
}

export async function fetchAlertDetail(alertId: string): Promise<AlertDetail> {
  const body = (await requestJson(`/api/admin/alerts/${encodeURIComponent(alertId)}`)) as { data?: AlertDetail };
  if (!body.data) throw new Error('Alert not found');
  return body.data;
}

export async function acknowledgeAlert(alertId: string, notes?: string): Promise<void> {
  await requestJson(`/api/admin/alerts/${encodeURIComponent(alertId)}/acknowledge`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(notes ? { notes } : {}),
  });
}

export async function resolveAlert(alertId: string, resolutionNotes: string): Promise<void> {
  await requestJson(`/api/admin/alerts/${encodeURIComponent(alertId)}/resolve`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resolution_notes: resolutionNotes }),
  });
}
