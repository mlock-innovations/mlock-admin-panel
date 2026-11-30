import { Flame, Hourglass, Inbox, Timer, UserX, type LucideIcon } from 'lucide-react';
import StatStrip, { type StatItem } from '@/components/shared/StatStrip';
import { buildSummaryItems, type SummaryItem } from '../lib/support-display';
import type { TicketSummary } from '../types/support.types';

const ICONS: Record<SummaryItem['key'], LucideIcon> = {
  active: Inbox,
  unassigned: UserX,
  urgent: Flame,
  waiting: Hourglass,
  resolution: Timer,
};

// The five figures above the ticket list.
export function SupportSummary({ summary }: { summary: TicketSummary | null }) {
  const items: StatItem[] = buildSummaryItems(summary).map((entry) => ({ ...entry, icon: ICONS[entry.key] }));
  return <StatStrip items={items} columns={5} />;
}
