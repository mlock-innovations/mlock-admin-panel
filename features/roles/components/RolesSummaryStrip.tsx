'use client';

import { MailPlus, Shield, ShieldCheck, Users } from 'lucide-react';
import StatStrip, { type StatItem } from '@/components/shared/StatStrip';
import { Skeleton } from '@/components/ui/skeleton';
import type { OverviewStats } from '../lib/roles-overview';

interface RolesSummaryStripProps {
  stats: OverviewStats;
  loading: boolean;
  /** False when the signed-in admin cannot see invitations, so the number is not shown instead of showing a wrong zero. */
  showInvites: boolean;
}

// Four numbers at the top of the page. Amber for Super Admins, because full access is the number to keep small.
export function RolesSummaryStrip({ stats, loading, showInvites }: RolesSummaryStripProps) {
  if (loading) return <Skeleton className="h-[116px] w-full rounded-2xl" />;

  const items: StatItem[] = [
    { key: 'roles', label: 'Roles', value: String(stats.roleCount), caption: 'Who can do what', icon: Shield, tone: 'info' },
    {
      key: 'admins',
      label: 'Admin users',
      value: String(stats.adminCount),
      caption: `${stats.activeAdminCount} active`,
      icon: Users,
      tone: 'success',
    },
    {
      key: 'super',
      label: 'Super Admins',
      value: String(stats.superAdminCount),
      caption: 'Active, with full access',
      icon: ShieldCheck,
      tone: 'warning',
    },
    {
      key: 'invites',
      label: 'Pending invites',
      value: showInvites ? String(stats.pendingInvites) : '—',
      caption: showInvites ? 'Waiting to be accepted' : 'Not available to you',
      icon: MailPlus,
      tone: 'neutral',
    },
  ];

  return <StatStrip items={items} columns={4} />;
}
