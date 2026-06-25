'use client';

import { RefreshCw, CalendarDays, TrendingUp, Users, AlertTriangle, Clock, MapPin } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import PageHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { useShiftReport } from '../hooks/useShiftReport';
import { formatRupees, formatDate } from '@/utils/formatters';
import { COLORS } from '@/utils/constants';

const SEVERITY_COLOR: Record<string, string> = {
  critical: '#ff453a',
  warning: '#ff9f0a',
  info: '#0071e3',
};

export function ShiftView() {
  const { report, loading, error, refresh } = useShiftReport();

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
      <PageHeader
        title="Shift Handoff Report"
        description={report ? `Generated at ${formatDate(report.generated_at)}` : 'Daily operational summary'}
        actions={headerActions}
      />
      {error && <ErrorBanner message={error} />}
      {loading && <LoadingSpinner />}
      {!loading && report && (
        <>
          {/* Bookings + Revenue + Users summary row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '24px' }}>

            {/* Bookings */}
            <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
              <CardHeader>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CalendarDays size={15} color={COLORS.accent} />
                  <CardTitle style={{ fontSize: '14px', fontWeight: '600', color: COLORS.text }}>Bookings Today</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div style={{ fontSize: '28px', fontWeight: '700', color: COLORS.text, marginBottom: '12px' }}>
                  {report.bookings.total_today}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                    <span style={{ color: COLORS.textFaint }}>Completed</span>
                    <span style={{ color: COLORS.success }}>{report.bookings.completed_today}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                    <span style={{ color: COLORS.textFaint }}>Cancelled</span>
                    <span style={{ color: COLORS.textMuted }}>{report.bookings.cancelled_today}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                    <span style={{ color: COLORS.textFaint }}>Active now</span>
                    <span style={{ color: COLORS.accent }}>{report.bookings.active_now}</span>
                  </div>
                  {report.bookings.overdue_now > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                      <span style={{ color: COLORS.textFaint }}>Overdue</span>
                      <span style={{ color: '#ff453a', fontWeight: '600' }}>{report.bookings.overdue_now}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Revenue */}
            <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
              <CardHeader>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <TrendingUp size={15} color={COLORS.success} />
                  <CardTitle style={{ fontSize: '14px', fontWeight: '600', color: COLORS.text }}>Revenue Today</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div style={{ fontSize: '28px', fontWeight: '700', color: COLORS.success, marginBottom: '12px' }}>
                  {formatRupees(report.revenue.revenue_today_paise)}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                    <span style={{ color: COLORS.textFaint }}>Refunds processed</span>
                    <span style={{ color: COLORS.textMuted }}>{report.revenue.refund_count_today}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                    <span style={{ color: COLORS.textFaint }}>Refund amount</span>
                    <span style={{ color: COLORS.textMuted }}>{formatRupees(report.revenue.refunds_today_paise)}</span>
                  </div>
                  {report.revenue.failed_refund_count > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                      <span style={{ color: COLORS.textFaint }}>Failed refunds</span>
                      <span style={{ color: '#ff453a', fontWeight: '600' }}>{report.revenue.failed_refund_count}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Users */}
            <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
              <CardHeader>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Users size={15} color={COLORS.purple} />
                  <CardTitle style={{ fontSize: '14px', fontWeight: '600', color: COLORS.text }}>New Users Today</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div style={{ fontSize: '28px', fontWeight: '700', color: COLORS.purple, marginBottom: '12px' }}>
                  {report.users.new_users_today}
                </div>
                <div style={{ fontSize: '12px', color: COLORS.textFaint }}>
                  New accounts registered since midnight.
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Overdue bookings */}
          <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, marginBottom: '24px' }}>
            <CardHeader>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Clock size={15} color={report.overdue_bookings.length > 0 ? '#ff453a' : COLORS.textFaint} />
                  <CardTitle style={{ fontSize: '15px', fontWeight: '600', color: COLORS.text }}>Overdue Bookings</CardTitle>
                </div>
                <Badge style={{
                  background: report.overdue_bookings.length > 0 ? '#2a0808' : '#1a1a1a',
                  color: report.overdue_bookings.length > 0 ? '#ff453a' : COLORS.textFaint,
                  border: `1px solid ${report.overdue_bookings.length > 0 ? '#4a1010' : COLORS.border}`,
                  fontSize: '11px',
                }}>
                  {report.overdue_bookings.length}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {report.overdue_bookings.length === 0 ? (
                <div style={{ fontSize: '13px', color: COLORS.textFaint }}>No overdue bookings. All clear.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                  <div style={{
                    display: 'grid', gridTemplateColumns: '1fr 160px 120px 100px',
                    padding: '6px 12px', fontSize: '11px', color: COLORS.textFaint,
                    textTransform: 'uppercase', letterSpacing: '0.5px',
                  }}>
                    <span>User</span><span>Location</span><span>Invoice</span><span>Overdue</span>
                  </div>
                  {report.overdue_bookings.map((b) => (
                    <div key={b.id} style={{
                      display: 'grid', gridTemplateColumns: '1fr 160px 120px 100px',
                      padding: '10px 12px', borderRadius: '6px',
                      background: '#1a0808', border: '1px solid #2a1010',
                      alignItems: 'center',
                    }}>
                      <div>
                        <div style={{ fontSize: '13px', color: COLORS.text, fontWeight: '500' }}>{b.user_name}</div>
                        <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>{b.user_phone}</div>
                      </div>
                      <div style={{ fontSize: '12px', color: COLORS.textMuted }}>{b.station_name} · {b.locker_number}</div>
                      <div style={{ fontSize: '12px', color: COLORS.textMuted, fontFamily: 'monospace' }}>{b.invoice_number}</div>
                      <div style={{ fontSize: '13px', color: '#ff453a', fontWeight: '600' }}>{b.minutes_overdue}m</div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Hardware alerts */}
          <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, marginBottom: '24px' }}>
            <CardHeader>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertTriangle size={15} color={report.unacknowledged_alerts.length > 0 ? COLORS.warning : COLORS.textFaint} />
                  <CardTitle style={{ fontSize: '15px', fontWeight: '600', color: COLORS.text }}>Unacknowledged Hardware Alerts</CardTitle>
                </div>
                <Badge style={{
                  background: report.unacknowledged_alerts.length > 0 ? '#2a1a00' : '#1a1a1a',
                  color: report.unacknowledged_alerts.length > 0 ? COLORS.warning : COLORS.textFaint,
                  border: `1px solid ${report.unacknowledged_alerts.length > 0 ? '#4a3000' : COLORS.border}`,
                  fontSize: '11px',
                }}>
                  {report.unacknowledged_alerts.length}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {report.unacknowledged_alerts.length === 0 ? (
                <div style={{ fontSize: '13px', color: COLORS.textFaint }}>No unacknowledged alerts. All hardware healthy.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {report.unacknowledged_alerts.map((a) => (
                    <div key={a.id} style={{
                      padding: '10px 12px', borderRadius: '6px',
                      background: '#111', border: `1px solid ${COLORS.border}`,
                      display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px',
                    }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '13px', color: COLORS.text, fontWeight: '500' }}>{a.message}</div>
                        <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '4px' }}>
                          {a.station_name} · {a.alert_type} · {formatDate(a.created_at)}
                        </div>
                      </div>
                      <Badge style={{
                        background: 'transparent',
                        color: SEVERITY_COLOR[a.severity] ?? COLORS.textMuted,
                        border: `1px solid ${SEVERITY_COLOR[a.severity] ?? COLORS.border}`,
                        fontSize: '10px', textTransform: 'uppercase', flexShrink: 0,
                      }}>
                        {a.severity}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Station snapshots */}
          <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
            <CardHeader>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MapPin size={15} color={COLORS.accent} />
                <CardTitle style={{ fontSize: '15px', fontWeight: '600', color: COLORS.text }}>Station Snapshot</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                <div style={{
                  display: 'grid', gridTemplateColumns: '1fr 100px 100px 120px',
                  padding: '6px 12px', fontSize: '11px', color: COLORS.textFaint,
                  textTransform: 'uppercase', letterSpacing: '0.5px',
                }}>
                  <span>Station</span><span>Today</span><span>Active</span><span>Occupancy</span>
                </div>
                {report.station_snapshots.map((s) => {
                  const pct = s.total_lockers > 0
                    ? Math.round((s.occupied_lockers / s.total_lockers) * 100)
                    : 0;
                  return (
                    <div key={s.station_id} style={{
                      display: 'grid', gridTemplateColumns: '1fr 100px 100px 120px',
                      padding: '10px 12px', borderRadius: '6px',
                      background: '#111', border: `1px solid ${COLORS.border}`,
                      alignItems: 'center',
                    }}>
                      <div style={{ fontSize: '13px', color: COLORS.text, fontWeight: '500' }}>{s.station_name}</div>
                      <div style={{ fontSize: '13px', color: COLORS.textMuted }}>{s.bookings_today}</div>
                      <div style={{ fontSize: '13px', color: COLORS.accent }}>{s.active_now}</div>
                      <div style={{ fontSize: '13px', color: pct > 70 ? COLORS.warning : COLORS.textMuted }}>
                        {s.occupied_lockers}/{s.total_lockers} ({pct}%)
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
