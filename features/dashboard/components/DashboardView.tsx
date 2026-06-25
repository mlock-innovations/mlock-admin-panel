'use client';

import { RefreshCw, MapPin, Lock, CalendarDays, Users, TrendingUp, Wifi } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import StatCard from '@/components/dashboard/StatCard';
import PageHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { useDashboard } from '../hooks/useDashboard';
import { formatRupees, formatNumber } from '@/utils/formatters';
import { COLORS } from '@/utils/constants';

export function DashboardView() {
  const { stats, loading, error, refresh } = useDashboard();

  const occupancyPct = stats && stats.total_lockers > 0
    ? Math.round((stats.occupied_lockers / stats.total_lockers) * 100)
    : 0;

  const headerActions = (
    <button
      onClick={refresh}
      style={{
        display: 'flex', alignItems: 'center', gap: '6px',
        padding: '6px 12px', borderRadius: '6px',
        background: '#1e1e1e', border: `1px solid ${COLORS.border}`,
        color: COLORS.textMuted, fontSize: '13px', cursor: 'pointer',
      }}
    >
      <RefreshCw size={13} /> Refresh
    </button>
  );

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader title="Dashboard" description="Network overview — auto-refreshes every 30 seconds" actions={headerActions} />
      {error && <ErrorBanner message={error} />}
      {loading && <LoadingSpinner />}
      {!loading && stats && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px', marginBottom: '16px' }}>
            <StatCard title="Total Stations"  value={stats.total_stations}            icon={<MapPin size={16} />}       accent={COLORS.accent} />
            <StatCard title="Total Lockers"   value={stats.total_lockers}             icon={<Lock size={16} />}         accent={COLORS.accent} sub={`${stats.occupied_lockers} occupied (${occupancyPct}%)`} />
            <StatCard title="Active Bookings" value={stats.active_bookings}           icon={<CalendarDays size={16} />} accent={COLORS.success} />
            <StatCard title="Total Users"     value={formatNumber(stats.total_users)} icon={<Users size={16} />}        accent={COLORS.purple} sub={`+${stats.new_users_today} today`} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px', marginBottom: '32px' }}>
            <StatCard title="Revenue Today"      value={formatRupees(stats.revenue_today_paise)}      icon={<TrendingUp size={16} />} accent={COLORS.success} />
            <StatCard title="Revenue This Month" value={formatRupees(stats.revenue_this_month_paise)} icon={<TrendingUp size={16} />} accent={COLORS.success} />
            <StatCard title="Locker Occupancy"   value={`${occupancyPct}%`}                           icon={<Lock size={16} />}       accent={COLORS.warning} sub={`${stats.occupied_lockers} of ${stats.total_lockers} in use`} />
            <StatCard title="Network Status"     value="Online"                                       icon={<Wifi size={16} />}       accent={COLORS.success} sub="All services healthy" />
          </div>
          <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
            <CardHeader>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <CardTitle style={{ fontSize: '15px', fontWeight: '600', color: COLORS.text }}>Station Health</CardTitle>
                <Badge style={{ background: '#0a2a0a', color: COLORS.success, border: '1px solid #1a4a1a', fontSize: '11px' }}>
                  {stats.total_stations} station{stats.total_stations !== 1 ? 's' : ''}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div style={{ color: COLORS.textFaint, fontSize: '13px' }}>
                Station map and health indicators will appear here once multiple stations are online.
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
