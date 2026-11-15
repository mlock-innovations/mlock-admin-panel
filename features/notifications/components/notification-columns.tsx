import type { DataTableColumn } from '@/components/data-table/DataTable';
import RowViewButton from '@/components/data-table/RowViewButton';
import EntityCell from '@/components/shared/EntityCell';
import ToneTag from '@/components/shared/ToneTag';
import { formatDate } from '@/utils/formatters';
import {
  describeRecipient,
  notificationChannelLabel,
  notificationChannelTone,
  notificationStatusLabel,
  notificationStatusTone,
  previewText,
  readLabel,
} from '../lib/notification-display';
import type { Notification } from '../types/notification.types';

export function buildNotificationColumns(onOpen: (notification: Notification) => void): DataTableColumn<Notification>[] {
  return [
    {
      key: 'sent',
      header: 'Sent',
      render: (n) => <span className="whitespace-nowrap text-sm text-foreground">{formatDate(n.sent_at ?? n.created_at)}</span>,
    },
    {
      key: 'recipient',
      header: 'Recipient',
      render: (n) => {
        const recipient = describeRecipient(n.user_name, n.user_phone);
        return <EntityCell primary={recipient.primary} secondary={recipient.secondary} />;
      },
    },
    {
      key: 'channel',
      header: 'Channel',
      render: (n) => <ToneTag tone={notificationChannelTone(n.channel)}>{notificationChannelLabel(n.channel)}</ToneTag>,
    },
    {
      key: 'message',
      header: 'Message',
      render: (n) => (
        <div className="min-w-0 max-w-sm">
          {n.title ? <div className="truncate text-sm font-medium text-foreground">{n.title}</div> : null}
          <div className="truncate text-xs text-muted-foreground">{previewText(n.body, 90)}</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (n) => <ToneTag tone={notificationStatusTone(n.status)}>{notificationStatusLabel(n.status)}</ToneTag>,
    },
    {
      key: 'read',
      header: 'Read',
      render: (n) => <span className={n.read_at ? 'text-sm text-foreground' : 'text-sm text-muted-foreground'}>{readLabel(n.read_at)}</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      className: 'w-24',
      render: (n) => (
        <RowViewButton ariaLabel={`View notification to ${describeRecipient(n.user_name, n.user_phone).primary}`} onView={() => onOpen(n)} />
      ),
    },
  ];
}
