import type { AuditListResponse } from '../types/audit.types';
import { DEFAULT_PAGE_SIZE } from '@/utils/constants';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json() as Promise<T>;
}

export async function fetchAuditLog(entityType: string, page: number, pageSize = DEFAULT_PAGE_SIZE): Promise<AuditListResponse> {
  const params = new URLSearchParams({ limit: String(pageSize), offset: String(page * pageSize) });
  if (entityType) params.set('entityType', entityType);
  const res = await fetch(`/api/admin/audit?${params.toString()}`);
  return handleResponse<AuditListResponse>(res);
}
