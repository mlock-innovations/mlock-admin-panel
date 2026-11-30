import type { DataTableColumn } from '@/components/data-table/DataTable';
import ToneTag from '@/components/shared/ToneTag';
import { formatDate, formatRupees } from '@/utils/formatters';
import { userDisplayName, userPhoneLabel } from '../../users/lib/user-display';
import { isStalePending, refundStatusLabel, refundStatusTone } from '../lib/refund-status';
import type { Refund } from '../types/refund.types';

const NONE = '\u2014';

// The columns of the refunds table. All wording and colours come from the tested lib functions.
// `now` decides which pending refunds are overdue.
export function buildRefundColumns(now: Date): DataTableColumn<Refund>[] {
  return [
    {
      key: 'date',
      header: 'Date',
      render: (refund) => <span className="whitespace-nowrap text-muted-foreground">{formatDate(refund.created_at)}</span>,
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (refund) => (
        <div className="space-y-0.5">
          <span className="block font-medium text-foreground">{userDisplayName(refund.user_name)}</span>
          <span className="block text-xs text-muted-foreground">{userPhoneLabel(refund.user_phone)}</span>
        </div>
      ),
    },
    {
      key: 'invoice',
      header: 'Invoice',
      render: (refund) => <span className="whitespace-nowrap font-mono text-xs text-muted-foreground">{refund.invoice_number ?? NONE}</span>,
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      render: (refund) => <span className="whitespace-nowrap font-semibold tabular-nums text-foreground">{formatRupees(refund.amount_paise)}</span>,
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (refund) => (
        <span className="block w-44 truncate text-muted-foreground" title={refund.reason ?? NONE}>
          {refund.reason ?? NONE}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (refund) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <ToneTag tone={refundStatusTone(refund.status)}>{refundStatusLabel(refund.status, refund.method)}</ToneTag>
          {isStalePending(refund, now) ? <ToneTag tone="danger">Overdue</ToneTag> : null}
        </div>
      ),
    },
  ];
}
