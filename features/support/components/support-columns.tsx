import type { DataTableColumn } from '@/components/data-table/DataTable';
import ToneTag from '@/components/shared/ToneTag';
import { TONE_TEXT } from '@/components/shared/tone';
import { formatDate, formatRelativeTime } from '@/utils/formatters';
import { isActive, priorityLabel, priorityTone, staleLabel, statusLabel, statusTone } from '../lib/support-display';
import type { TicketRow } from '../types/support.types';

const NONE = '\u2014';

// The columns of the ticket table. Wording and colours come from the tested lib functions.
export function buildSupportColumns(): DataTableColumn<TicketRow>[] {
  return [
    {
      key: 'priority',
      header: 'Priority',
      render: (ticket) => <ToneTag tone={priorityTone(ticket.priority)}>{priorityLabel(ticket.priority)}</ToneTag>,
    },
    {
      key: 'ticket',
      header: 'Ticket',
      render: (ticket) => (
        <div className="max-w-md space-y-0.5">
          <span className="block truncate font-medium text-foreground" title={ticket.subject}>{ticket.subject}</span>
          {ticket.description_preview ? <span className="block truncate text-xs text-muted-foreground">{ticket.description_preview}</span> : null}
          {ticket.invoice_number ? <span className="block font-mono text-xs text-muted-foreground">{ticket.invoice_number}</span> : null}
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (ticket) => (
        <div className="space-y-0.5">
          <span className="block text-foreground">{ticket.user_name ?? NONE}</span>
          {ticket.user_phone ? <span className="block text-xs text-muted-foreground">{ticket.user_phone}</span> : null}
        </div>
      ),
    },
    {
      key: 'owner',
      header: 'Owner',
      render: (ticket) =>
        ticket.assigned_to_name ? (
          <span className="text-foreground">{ticket.assigned_to_name}</span>
        ) : (
          <span className="text-muted-foreground">{isActive(ticket.status) ? 'Unassigned' : NONE}</span>
        ),
    },
    {
      key: 'opened',
      header: 'Opened',
      render: (ticket) => {
        const stale = staleLabel(ticket);
        return (
          <div className="space-y-0.5">
            <span className="block whitespace-nowrap text-foreground" title={formatDate(ticket.created_at)}>{formatRelativeTime(ticket.created_at)}</span>
            {stale ? <span className="block text-xs font-medium" style={{ color: TONE_TEXT.warning }}>{stale}</span> : null}
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (ticket) => <ToneTag tone={statusTone(ticket.status)}>{statusLabel(ticket.status)}</ToneTag>,
    },
  ];
}
