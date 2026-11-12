'use client';

import { Bell, Mail, Smartphone, type LucideIcon } from 'lucide-react';
import SlideOver from '@/components/overlay/SlideOver';
import CopyableValue from '@/components/shared/CopyableValue';
import EntityLink from '@/components/shared/EntityLink';
import ErrorBanner from '@/components/shared/ErrorBanner';
import IconTile from '@/components/shared/IconTile';
import SectionCard from '@/components/shared/SectionCard';
import StackedDetails, { type StackedItem } from '@/components/shared/StackedDetails';
import ToneTag from '@/components/shared/ToneTag';
import { Skeleton } from '@/components/ui/skeleton';
import { bookingDetailHref, userDetailHref } from '@/utils/entity-links';
import { formatDate } from '@/utils/formatters';
import { useNotificationDetail } from '../hooks/useNotificationDetail';
import {
  describeRecipient,
  notificationChannelLabel,
  notificationChannelTone,
  notificationReference,
  notificationStatusLabel,
  notificationStatusTone,
  readLabel,
} from '../lib/notification-display';
import type { Notification } from '../types/notification.types';

const CHANNEL_ICONS = new Map<string, LucideIcon>([
  ['push', Smartphone],
  ['email', Mail],
]);

interface NotificationDetailSheetProps {
  notificationId: string;
  onClose: () => void;
}

function deliveryFacts(notification: Notification): StackedItem[] {
  const items: StackedItem[] = [
    { label: 'Channel', value: notificationChannelLabel(notification.channel) },
    { label: 'Status', value: notificationStatusLabel(notification.status) },
    { label: 'Sent', value: formatDate(notification.sent_at ?? notification.created_at) },
    { label: 'Opened in the app', value: notification.read_at ? formatDate(notification.read_at) : 'Not opened yet' },
  ];
  if (notification.reference_type && !notificationReference(notification.reference_type, notification.reference_id)) {
    items.push({ label: 'Related to', value: <span className="capitalize">{notification.reference_type.replace(/_/g, ' ')}</span> });
  }
  items.push({ label: 'Notification ID', value: <CopyableValue value={notification.id} label="notification ID" /> });
  return items;
}

// The detail of one notification, opened from a History row. The open notification is kept in the
// URL (?open=<id>), so the sheet loads it by id and a refresh brings the same sheet back.
// A wide slide-over: recipient and delivery facts on the left, the message itself on the right.
export function NotificationDetailSheet({ notificationId, onClose }: NotificationDetailSheetProps) {
  const { notification, loading, error } = useNotificationDetail(notificationId);

  const recipient = notification ? describeRecipient(notification.user_name, notification.user_phone) : null;
  const reference = notification ? notificationReference(notification.reference_type, notification.reference_id) : null;
  const Icon = notification ? (CHANNEL_ICONS.get(notification.channel) ?? Bell) : Bell;

  return (
    <SlideOver
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="wide"
      bare
      leading={notification ? <IconTile icon={Icon} tone={notificationChannelTone(notification.channel)} size={44} /> : undefined}
      title={notification ? (notification.title ?? 'Notification') : 'Notification'}
      subtitle={
        notification
          ? `${notificationChannelLabel(notification.channel)} \u00b7 ${formatDate(notification.sent_at ?? notification.created_at)}`
          : undefined
      }
      headerExtra={
        notification ? (
          <div className="flex flex-wrap items-center gap-2">
            <ToneTag tone={notificationStatusTone(notification.status)}>{notificationStatusLabel(notification.status)}</ToneTag>
            <ToneTag tone={notification.read_at ? 'success' : 'neutral'}>{readLabel(notification.read_at)}</ToneTag>
          </div>
        ) : undefined
      }
    >
      {error ? (
        <div className="p-5">
          <ErrorBanner message={error} />
        </div>
      ) : !notification || !recipient ? (
        <div className="space-y-4 p-5" aria-busy={loading}>
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
          <aside className="space-y-4 border-b border-border bg-muted/30 p-5 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
            <SectionCard title="Recipient">
              <div className="min-w-0">
                <div className="font-medium text-foreground">
                  {notification.user_id ? (
                    <EntityLink href={userDetailHref(notification.user_id)} ariaLabel={`Open ${recipient.primary} in Users`}>
                      {recipient.primary}
                    </EntityLink>
                  ) : (
                    recipient.primary
                  )}
                </div>
                {recipient.secondary ? <div className="mt-0.5 text-xs text-muted-foreground">{recipient.secondary}</div> : null}
              </div>
            </SectionCard>

            {reference ? (
              <SectionCard title="Related booking">
                <EntityLink href={bookingDetailHref(reference.id)} ariaLabel="Open this booking in Bookings">
                  Open the booking
                </EntityLink>
              </SectionCard>
            ) : null}

            <SectionCard title="Delivery">
              <StackedDetails items={deliveryFacts(notification)} />
            </SectionCard>
          </aside>

          <div className="min-h-0 p-5 lg:overflow-y-auto">
            <SectionCard title="Message">
              {notification.title ? <p className="text-base font-semibold break-words text-foreground">{notification.title}</p> : null}
              <p className={notification.title ? 'mt-2 text-sm whitespace-pre-wrap break-words text-foreground' : 'text-sm whitespace-pre-wrap break-words text-foreground'}>
                {notification.body}
              </p>
            </SectionCard>
          </div>
        </div>
      )}
    </SlideOver>
  );
}
