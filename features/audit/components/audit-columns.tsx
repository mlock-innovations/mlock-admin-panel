import type { DataTableColumn } from '@/components/data-table/DataTable';
import ToneTag from '@/components/shared/ToneTag';
import { formatDate, formatRelativeTime, formatShortId } from '@/utils/formatters';
import { actionLabel, actionTone, entityLabel, summarizeEntry } from '../lib/audit-display';
import type { AuditEntry } from '../types/audit.types';

const NONE = '\u2014';

// The columns of the audit table. All wording and colours come from the tested lib functions.
export function buildAuditColumns(): DataTableColumn<AuditEntry>[] {
  return [
    {
      key: 'when',
      header: 'When',
      render: (entry) => (
        <div className="space-y-0.5">
          <span className="block whitespace-nowrap text-foreground">{formatDate(entry.created_at)}</span>
          <span className="block text-xs text-muted-foreground">{formatRelativeTime(entry.created_at)}</span>
        </div>
      ),
    },
    {
      key: 'admin',
      header: 'Admin',
      render: (entry) => (
        <div className="space-y-0.5">
          <span className="block font-medium text-foreground">{entry.admin_name ?? formatShortId(entry.admin_id)}</span>
          <span className="block font-mono text-xs text-muted-foreground">{entry.ip_address ?? NONE}</span>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (entry) => <ToneTag tone={actionTone(entry.action)}>{actionLabel(entry.action)}</ToneTag>,
    },
    {
      key: 'record',
      header: 'Record',
      render: (entry) => (
        <div className="space-y-0.5">
          <span className="block text-foreground">{entry.entity_type ? entityLabel(entry.entity_type) : NONE}</span>
          {entry.entity_id ? <span className="block font-mono text-xs text-muted-foreground">{entry.entity_id.slice(0, 8)}</span> : null}
        </div>
      ),
    },
    {
      key: 'changes',
      header: 'What changed',
      render: (entry) => {
        const summary = summarizeEntry(entry);
        return summary === '' ? (
          <span className="text-muted-foreground">{NONE}</span>
        ) : (
          <span className="block max-w-md truncate text-muted-foreground" title={summary}>
            {summary}
          </span>
        );
      },
    },
  ];
}
