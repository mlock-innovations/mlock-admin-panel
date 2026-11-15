'use client';

import { useMemo } from 'react';
import {
  CalendarDays,
  Gauge,
  IndianRupee,
  Lock,
  MapPin,
  RefreshCw,
  TrendingUp,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react';
import PageContainer from '@/components/layout/PageContainer';
import PageHeader from '@/components/layout/PageHeader';
import ErrorBanner from '@/components/shared/ErrorBanner';
import StatStrip, { type StatItem } from '@/components/shared/StatStrip';
import ToneTag from '@/components/shared/ToneTag';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { canAccess, useAdmin } from '@/lib/admin-context';
import { REFRESH_INTERVAL_DASHBOARD } from '@/utils/constants';
import { formatDate, formatRupees, formatTimeOnly } from '@/utils/formatters';
import { useDashboard } from '../hooks/useDashboard';
import { useLowBalanceAlerts } from '../hooks/useLowBalanceAlerts';
import { buildDashboardStats, dashboardRows, type DashboardStat, type DashboardStatKey } from '../lib/dashboard-summary';
import { lowBalanceMode } from '../lib/low-balance-view';

const ICONS: Record<DashboardStatKey, LucideIcon> = {
  revenueToday: IndianRupee,
  activeBookings: CalendarDays,
  occupancy: Gauge,
  newUsers: UserPlus,
  stations: MapPin,
  lockers: Lock,
  users: Users,
  revenueMonth: TrendingUp,
};

function toItems(stats: DashboardStat[]): StatItem[] {
  return stats.map((stat) => ({ ...stat, icon: ICONS[stat.key] }));
}

// A row of one, two or three cells gets exactly that many columns; a full row keeps four.
function columnsFor(count: number): 1 | 2 | 3 | 4 {
  if (count >= 4) return 4;
  if (count === 3) return 3;
  if (count === 2) return 2;
  return 1;
}

// Only mounted for admins who may read the wallet, so a role without it never asks (and is never refused every minute).
function LowBalanceAlerts() {
  const { users, loading, error } = useLowBalanceAlerts();
  const mode = lowBalanceMode({ loading, error, count: users.length });

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="text-base">Low wallet balance</CardTitle>
          {(mode === 'list' || mode === 'empty') && (
            <ToneTag tone={users.length > 0 ? 'warning' : 'neutral'}>{users.length} {users.length === 1 ? 'user' : 'users'}</ToneTag>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {mode === 'loading' && <Skeleton className="h-12 w-full" />}
        {mode === 'error' && <ErrorBanner message={`Could not load the low-balance list (${error}).`} />}
        {mode === 'empty' && (
          <p className="text-sm text-muted-foreground">No active bookings with a wallet balance under ₹50.</p>
        )}
        {mode === 'list' && (
          <ul className="divide-y divide-border">
            {users.map((user) => (
              <li
                key={user.user_id}
                className="grid grid-cols-2 items-center gap-3 py-3 sm:grid-cols-[1fr_9rem_6rem_12rem]"
              >
                <div>
                  <div className="text-sm font-medium text-foreground">{user.full_name}</div>
                  <div className="text-xs text-muted-foreground">{user.phone_number}</div>
                </div>
                <div className="font-mono text-xs text-muted-foreground">{user.invoice_number}</div>
                <div>
                  <ToneTag tone="warning">{formatRupees(user.balance_paise)}</ToneTag>
                </div>
                <div className="text-xs text-muted-foreground">Ends {formatDate(user.scheduled_end)}</div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function NoFigures() {
  return (
    <Card>
      <CardContent className="py-8 text-center">
        <p className="text-sm font-medium text-foreground">No figures for your role</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Your role can open the Dashboard, but it is not set up to see station, locker, booking, revenue or user figures. Ask a Super Admin if you need them.
        </p>
      </CardContent>
    </Card>
  );
}

export function DashboardView() {
  const { stats, loading, refreshing, error, updatedAt, refresh } = useDashboard();
  const { admin } = useAdmin();
  const rows = useMemo(() => (stats ? dashboardRows(buildDashboardStats(stats)) : null), [stats]);
  const canSeeLowBalance = admin !== null && canAccess(admin.permissions, 'wallet', 'read');

  const seconds = REFRESH_INTERVAL_DASHBOARD / 1000;
  const description = updatedAt
    ? `Updated ${formatTimeOnly(updatedAt.toISOString())}. Refreshes every ${seconds} seconds.`
    : `Refreshes every ${seconds} seconds.`;

  const errorMessage = error && stats ? `Could not refresh the numbers (${error}). Showing the last update.` : error;

  const refreshButton = (
    <Button type="button" variant="outline" size="sm" onClick={refresh} disabled={refreshing}>
      <RefreshCw className={refreshing ? 'animate-spin' : undefined} />
      Refresh
    </Button>
  );

  return (
    <PageContainer>
      <PageHeader title="Dashboard" description={description} actions={refreshButton} />
      {errorMessage && (
        <div className="mb-4">
          <ErrorBanner message={errorMessage} />
        </div>
      )}
      <div className="space-y-4">
        {rows ? (
          rows.length > 0 ? (
            rows.map((row) => (
              <StatStrip key={row.map((cell) => cell.key).join('-')} items={toItems(row)} columns={columnsFor(row.length)} />
            ))
          ) : (
            <NoFigures />
          )
        ) : (
          loading && (
            <>
              <Skeleton className="h-[116px] w-full rounded-2xl" />
              <Skeleton className="h-[116px] w-full rounded-2xl" />
            </>
          )
        )}
        {canSeeLowBalance && <LowBalanceAlerts />}
      </div>
    </PageContainer>
  );
}
