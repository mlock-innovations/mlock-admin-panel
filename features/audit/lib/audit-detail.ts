import { formatDate } from '@/utils/formatters';
import { describeBrowser } from '@/features/account/lib/account-logic';
import type { AuditEntry } from '../types/audit.types';

/** The label/value rows shown at the top of the audit entry side panel. */
export function buildDetailRows(entry: AuditEntry): [string, string][] {
  return [
    ['Admin', entry.admin_name ?? entry.admin_id],
    ['Time', formatDate(entry.created_at)],
    ['Entity Type', entry.entity_type ?? '—'],
    ['Entity ID', entry.entity_id ?? '—'],
    ['IP Address', entry.ip_address ?? '—'],
    ['Browser', describeBrowser(entry.user_agent ?? null)],
    ['User agent', entry.user_agent ?? '—'],
  ];
}
