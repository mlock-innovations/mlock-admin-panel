import { Copy, Send, Trash2 } from 'lucide-react';
import type { DataTableColumn } from '@/components/data-table/DataTable';
import EntityCell from '@/components/shared/EntityCell';
import ToneTag from '@/components/shared/ToneTag';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/utils/formatters';
import { notificationChannelLabel, notificationChannelTone, previewText } from '../lib/notification-display';
import { duplicateFormValues, templateCategoryLabel, templateCategoryTone } from '../lib/template-display';
import type { NotificationTemplate } from '../types/template.types';

interface TemplateColumnActions {
  onUse: (template: NotificationTemplate) => void;
  onDuplicate: (template: NotificationTemplate) => void;
  onDelete: (template: NotificationTemplate) => void;
  /** False hides Duplicate and Delete from admins who may not change templates. */
  canChange: boolean;
  /** False hides Use from admins who may not send broadcasts. */
  canUse: boolean;
  deletingId: string | null;
}

export function buildTemplateColumns({ onUse, onDuplicate, onDelete, deletingId, canChange, canUse }: TemplateColumnActions): DataTableColumn<NotificationTemplate>[] {
  return [
    {
      key: 'template',
      header: 'Template',
      render: (t) => <EntityCell primary={t.name} secondary={t.title} />,
    },
    {
      key: 'category',
      header: 'Category',
      render: (t) => <ToneTag tone={templateCategoryTone(t.category)}>{templateCategoryLabel(t.category)}</ToneTag>,
    },
    {
      key: 'channel',
      header: 'Channel',
      render: (t) => <ToneTag tone={notificationChannelTone(t.channel)}>{notificationChannelLabel(t.channel)}</ToneTag>,
    },
    {
      key: 'message',
      header: 'Message',
      render: (t) => <div className="max-w-xs truncate text-xs text-muted-foreground">{previewText(t.body, 90)}</div>,
    },
    {
      key: 'created',
      header: 'Created',
      render: (t) => <span className="whitespace-nowrap text-sm text-foreground">{formatDate(t.created_at)}</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      className: 'w-56',
      render: (t) => (
        <div className="flex items-center justify-end gap-1.5">
          {canUse ? (
            <Button type="button" variant="outline" size="sm" onClick={() => onUse(t)} aria-label={`Send a broadcast using ${t.name}`}>
              <Send className="size-3.5" />
              Use
            </Button>
          ) : null}
          {canChange && duplicateFormValues(t) !== null ? (
            <Button type="button" variant="ghost" size="icon" onClick={() => onDuplicate(t)} aria-label={`Duplicate ${t.name}`} title="Duplicate">
              <Copy className="size-4" />
            </Button>
          ) : null}
          {canChange ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="text-muted-foreground hover:text-destructive"
              disabled={deletingId === t.id}
              onClick={() => onDelete(t)}
              aria-label={`Delete ${t.name}`}
              title="Delete"
            >
              <Trash2 className="size-4" />
            </Button>
          ) : null}
        </div>
      ),
    },
  ];
}
