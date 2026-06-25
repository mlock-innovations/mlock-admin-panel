'use client';

import { useState } from 'react';
import { useNotifications } from '../hooks/useNotifications';
import { BroadcastPanel } from './BroadcastPanel';
import StatusBadge from '@/components/shared/StatusBadge';
import { Card, CardContent } from '@/components/ui/card';
import PageHeader from '@/components/layout/PageHeader';
import { Bell } from 'lucide-react';
import { formatDate } from '@/utils/formatters';
import { COLORS } from '@/utils/constants';
import { CHANNEL_COLORS, STATUS_MAP } from '../types/notification.types';

export function NotificationsView() {
  const { notifications, loading, error, page, setPage, channelCounts, hasMore } = useNotifications();
  const [showBroadcast, setShowBroadcast] = useState(false);

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '24px' }}>
        <PageHeader title="Notifications" description="All notifications sent to users" />
        <button onClick={() => setShowBroadcast(true)} style={{ background: COLORS.accent, border: 'none', borderRadius: '8px', color: COLORS.text, fontSize: '13px', padding: '9px 18px', cursor: 'pointer', fontWeight: '600', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '7px' }}>
          <Bell size={14} /> Broadcast
        </button>
      </div>

      {Object.keys(channelCounts).length > 0 && (
        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
          {Object.entries(channelCounts).map(([channel, count]) => {
            const colors = CHANNEL_COLORS[channel] ?? { color: '#aaa', bg: '#1a1a1a', border: '#333' };
            return (
              <div key={channel} style={{ background: colors.bg, border: `1px solid ${colors.border}`, borderRadius: '8px', padding: '10px 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ fontSize: '18px', fontWeight: '700', color: colors.color }}>{count}</div>
                <div style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{channel}</div>
              </div>
            );
          })}
        </div>
      )}

      {error && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px', marginBottom: '16px' }}>{error}</div>}

      <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
        <CardContent style={{ padding: '0' }}>
          {loading ? (
            <div style={{ padding: '48px', textAlign: 'center', color: '#444', fontSize: '13px' }}>Loading notifications…</div>
          ) : notifications.length === 0 ? (
            <div style={{ padding: '60px', textAlign: 'center' }}>
              <Bell size={32} style={{ color: '#333', display: 'block', margin: '0 auto 12px' }} />
              <div style={{ color: COLORS.textFaint, fontSize: '14px', fontWeight: '500', marginBottom: '6px' }}>No notifications sent yet</div>
              <div style={{ color: '#333', fontSize: '12px' }}>Push, SMS, and email notifications will appear here</div>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                  {['Sent', 'User', 'Channel', 'Title', 'Message', 'Status'].map((h) => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', color: COLORS.textFaint, fontWeight: '500', whiteSpace: 'nowrap', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {notifications.map((n) => {
                  const colors = CHANNEL_COLORS[n.channel] ?? { color: '#aaa', bg: '#1a1a1a', border: '#333' };
                  return (
                    <tr key={n.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
                      <td style={{ padding: '12px 16px', color: COLORS.textFaint, whiteSpace: 'nowrap', fontSize: '12px' }}>{formatDate(n.sent_at ?? n.created_at)}</td>
                      <td style={{ padding: '12px 16px', color: COLORS.text, fontWeight: '500' }}>{n.user_name ?? '—'}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', color: colors.color, background: colors.bg, border: `1px solid ${colors.border}` }}>{n.channel}</span>
                      </td>
                      <td style={{ padding: '12px 16px', color: '#aaa' }}>{n.title ?? '—'}</td>
                      <td style={{ padding: '12px 16px', color: '#666', fontSize: '12px', maxWidth: '280px' }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{n.body}</div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <StatusBadge status={STATUS_MAP[n.status] ?? 'inactive'} label={n.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {(page > 0 || hasMore) && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', marginTop: '16px', gap: '8px' }}>
          <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}
            style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: page === 0 ? COLORS.border : '#aaa', fontSize: '13px', padding: '6px 14px', cursor: page === 0 ? 'not-allowed' : 'pointer' }}>← Prev</button>
          <span style={{ fontSize: '12px', color: COLORS.textFaint }}>Page {page + 1}</span>
          <button onClick={() => setPage((p) => p + 1)} disabled={!hasMore}
            style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: hasMore ? '#aaa' : COLORS.border, fontSize: '13px', padding: '6px 14px', cursor: hasMore ? 'pointer' : 'not-allowed' }}>Next →</button>
        </div>
      )}

      {showBroadcast && <BroadcastPanel onClose={() => setShowBroadcast(false)} />}
    </div>
  );
}
