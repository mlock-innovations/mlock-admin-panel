'use client';

import { useMemo } from 'react';
import { CalendarDays, Mail, MailOpen, Send, Smartphone, type LucideIcon } from 'lucide-react';
import StatStrip, { type StatItem } from '@/components/shared/StatStrip';
import { Skeleton } from '@/components/ui/skeleton';
import { buildNotificationStats, type NotificationStatKey, type NotificationsSummary } from '../lib/notifications-summary';

const ICONS: Record<NotificationStatKey, LucideIcon> = {
  total: Send,
  today: CalendarDays,
  push: Smartphone,
  email: Mail,
  read: MailOpen,
};

interface NotificationsSummaryCardsProps {
  summary: NotificationsSummary | null;
  loading: boolean;
}

// The five cards above the History table. If the totals could not be loaded the
// cards are simply left out, so the list below keeps working.
export function NotificationsSummaryCards({ summary, loading }: NotificationsSummaryCardsProps) {
  const items = useMemo<StatItem[]>(
    () =>
      summary
        ? buildNotificationStats(summary).map((stat) => ({
            key: stat.key,
            label: stat.label,
            value: stat.value,
            caption: stat.caption,
            icon: ICONS[stat.key],
            tone: stat.tone,
          }))
        : [],
    [summary],
  );

  if (loading) return <Skeleton className="mb-6 h-[116px] w-full rounded-2xl" />;
  if (!summary) return null;
  return (
    <div className="mb-6">
      <StatStrip items={items} />
    </div>
  );
}
