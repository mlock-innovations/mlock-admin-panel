import type { AuditEntry, AuditListResponse } from '../types/audit.types';
import { buildAuditQuery, buildRelatedQuery, type AuditFilters, type AuditRelatedFilter } from '../lib/audit-query';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json() as Promise<T>;
}

export async function fetchAuditLog(filters: AuditFilters, page: number, pageSize: number): Promise<AuditListResponse> {
  const res = await fetch(`/api/admin/audit?${buildAuditQuery(filters, page, pageSize)}`);
  return handleResponse<AuditListResponse>(res);
}

/** The newest actions on one record or by one admin, for the side panel. */
export async function fetchRelatedAudit(related: AuditRelatedFilter, limit: number): Promise<AuditEntry[]> {
  const res = await fetch(`/api/admin/audit?${buildRelatedQuery(related, limit)}`);
  const body = await handleResponse<AuditListResponse>(res);
  return body.data;
}
