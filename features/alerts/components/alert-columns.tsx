import type { DataTableColumn } from '@/components/data-table/DataTable';
import ToneTag from '@/components/shared/ToneTag';
import { formatDate } from '@/utils/formatters';
import { userDisplayName, userPhoneLabel } from '../../users/lib/user-display';
import { alertAmountLabel } from '../lib/alert-detail';
import { alertStatusLabel, alertStatusTone, alertTypeLabel, severityLabel, severityTone } from '../lib/alert-display';
import type { AlertItem } from '../types/alert.types';

const NONE = '\u2014';

// The columns of the alerts table. All wording and colours come from the tested lib functions.
export function buildAlertColumns(): DataTableColumn<AlertItem>[] {
  return [
    {
      key: 'date',
      header: 'Raised',
      render: (alert) => <span className="whitespace-nowrap text-muted-foreground">{formatDate(alert.created_at)}</span>,
    },
    {
      key: 'severity',
      header: 'Severity',
      render: (alert) => <ToneTag tone={severityTone(alert.severity)}>{severityLabel(alert.severity)}</ToneTag>,
    },
    {
      key: 'what',
      header: 'What happened',
      render: (alert) => (
        <div className="max-w-sm space-y-0.5">
          <span className="block truncate font-medium text-foreground" title={alert.title}>
            {alert.title}
          </span>
          <span className="block text-xs text-muted-foreground">{alertTypeLabel(alert.alert_type)}</span>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (alert) =>
        alert.user_name || alert.user_phone ? (
          <div className="space-y-0.5">
            <span className="block font-medium text-foreground">{userDisplayName(alert.user_name)}</span>
            <span className="block text-xs text-muted-foreground">{userPhoneLabel(alert.user_phone)}</span>
          </div>
        ) : (
          <span className="text-muted-foreground">{NONE}</span>
        ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      render: (alert) => <span className="whitespace-nowrap font-semibold tabular-nums text-foreground">{alertAmountLabel(alert.amount_paise) ?? NONE}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (alert) => <ToneTag tone={alertStatusTone(alert.status)}>{alertStatusLabel(alert.status)}</ToneTag>,
    },
  ];
}
