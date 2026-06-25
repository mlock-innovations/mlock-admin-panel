'use client';

import { RefreshCw, MapPin, Lock, CalendarDays, Users, TrendingUp, Wifi, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import StatCard from '@/components/dashboard/StatCard';
import PageHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { useDashboard } from '../hooks/useDashboard';
import { useLowBalanceAlerts } from '../hooks/useLowBalanceAlerts';
import { formatRupees, formatNumber, formatDate } from '@/utils/formatters';
import { COLORS } from '@/utils/constants';

export function DashboardView() {
  const { stats, loading, error, refresh } = useDashboard();
  const { users: lowBalanceUsers, loading: alertsLoading } = useLowBalanceAlerts();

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

          {/* Low Balance Alerts Widget */}
          <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, marginBottom: '24px' }}>
            <CardHeader>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertTriangle size={15} color={COLORS.warning} />
                  <CardTitle style={{ fontSize: '15px', fontWeight: '600', color: COLORS.text }}>Low Balance Alerts</CardTitle>
                </div>
                <Badge style={{
                  background: lowBalanceUsers.length > 0 ? '#2a1a00' : '#0a0a0a',
                  color: lowBalanceUsers.length > 0 ? COLORS.warning : COLORS.textFaint,
                  border: `1px solid ${lowBalanceUsers.length > 0 ? '#4a3000' : COLORS.border}`,
                  fontSize: '11px'
                }}>
                  {alertsLoading ? '...' : `${lowBalanceUsers.length} user${lowBalanceUsers.length !== 1 ? 's' : ''}`}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {alertsLoading && (
                <div style={{ color: COLORS.textFaint, fontSize: '13px' }}>Loading alerts...</div>
              )}
              {!alertsLoading && lowBalanceUsers.length === 0 && (
                <div style={{ color: COLORS.textFaint, fontSize: '13px' }}>
                  No active bookings with wallet balance under ₹50.
                </div>
              )}
              {!alertsLoading && lowBalanceUsers.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 140px 100px 180px',
                    padding: '6px 12px',
                    fontSize: '11px',
                    color: COLORS.textFaint,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  }}>
                    <span>User</span>
                    <span>Booking</span>
                    <span>Balance</span>
                    <span>Expires</span>
                  </div>
                  {lowBalanceUsers.map((user) => (
                    <div key={user.user_id} style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 140px 100px 180px',
                      padding: '10px 12px',
                      borderRadius: '6px',
                      background: '#1a1200',
                      border: '1px solid #2a2000',
                      alignItems: 'center',
                    }}>
                      <div>
                        <div style={{ fontSize: '13px', color: COLORS.text, fontWeight: '500' }}>{user.full_name}</div>
                        <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>{user.phone_number}</div>
                      </div>
                      <div style={{ fontSize: '12px', color: COLORS.textMuted, fontFamily: 'monospace' }}>{user.invoice_number}</div>
                      <div style={{ fontSize: '13px', color: COLORS.warning, fontWeight: '600' }}>{formatRupees(user.balance_paise)}</div>
                      <div style={{ fontSize: '12px', color: COLORS.textMuted }}>{formatDate(user.scheduled_end)}</div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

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
