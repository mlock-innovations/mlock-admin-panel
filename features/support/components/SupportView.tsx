'use client';

import { useState } from 'react';
import { useSupport } from '../hooks/useSupport';
import { TicketDetailPanel } from './TicketDetailPanel';
import StatusBadge from '@/components/shared/StatusBadge';
import { Card, CardContent } from '@/components/ui/card';
import PageHeader from '@/components/layout/PageHeader';
import { HeadphonesIcon } from 'lucide-react';
import { formatRelativeTime } from '@/utils/formatters';
import { COLORS } from '@/utils/constants';
import { STATUSES, PRIORITIES, STATUS_BADGE_MAP, PRIORITY_COLORS } from '../types/support.types';

export function SupportView() {
  const { tickets, total, loading, error, filters, pagination, setStatus, setPriority, clearFilters, refresh } = useSupport();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const hasActiveFilters = filters.status || filters.priority;

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader title="Support" description={total > 0 ? `${total} ticket${total !== 1 ? 's' : ''}` : 'Customer support ticket queue'} />

      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: '20px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</label>
          <select value={filters.status} onChange={(e) => setStatus(e.target.value)}
            style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: filters.status ? COLORS.text : COLORS.textFaint, fontSize: '13px', padding: '7px 10px', outline: 'none', cursor: 'pointer' }}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Priority</label>
          <select value={filters.priority} onChange={(e) => setPriority(e.target.value)}
            style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: filters.priority ? COLORS.text : COLORS.textFaint, fontSize: '13px', padding: '7px 10px', outline: 'none', cursor: 'pointer' }}>
            <option value="">All priorities</option>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        {hasActiveFilters && (
          <button onClick={clearFilters} style={{ background: 'none', border: `1px solid ${COLORS.border}`, borderRadius: '6px', color: COLORS.textMuted, fontSize: '13px', padding: '8px 12px', cursor: 'pointer' }}>Clear</button>
        )}
      </div>

      {error && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px', marginBottom: '16px' }}>{error}</div>}

      <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
        <CardContent style={{ padding: '0' }}>
          {loading ? (
            <div style={{ padding: '48px', textAlign: 'center', color: '#444', fontSize: '13px' }}>Loading tickets…</div>
          ) : tickets.length === 0 ? (
            <div style={{ padding: '60px', textAlign: 'center' }}>
              <HeadphonesIcon size={32} style={{ color: '#333', display: 'block', margin: '0 auto 12px' }} />
              <div style={{ color: COLORS.textFaint, fontSize: '14px', fontWeight: '500', marginBottom: '6px' }}>No support tickets</div>
              <div style={{ color: '#333', fontSize: '12px' }}>Customer support tickets will appear here</div>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                  {['Priority', 'Subject', 'User', 'Invoice', 'Assigned', 'Created', 'Status'].map((h) => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', color: COLORS.textFaint, fontWeight: '500', whiteSpace: 'nowrap', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => {
                  const pc = PRIORITY_COLORS[t.priority] ?? PRIORITY_COLORS.normal;
                  const isSelected = t.id === selectedId;
                  return (
                    <tr key={t.id} onClick={() => setSelectedId(t.id === selectedId ? null : t.id)}
                      style={{ borderBottom: '1px solid #1a1a1a', cursor: 'pointer', background: isSelected ? '#1e1e1e' : 'transparent', transition: 'background 0.1s' }}
                      onMouseEnter={(e) => { if (!isSelected) (e.currentTarget as HTMLTableRowElement).style.background = COLORS.card; }}
                      onMouseLeave={(e) => { if (!isSelected) (e.currentTarget as HTMLTableRowElement).style.background = 'transparent'; }}>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', color: pc.color, background: pc.bg, border: `1px solid ${pc.border}` }}>{t.priority}</span>
                      </td>
                      <td style={{ padding: '12px 16px', color: COLORS.text, fontWeight: '500', maxWidth: '220px' }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.subject}</div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ color: '#aaa' }}>{t.user_name ?? '—'}</div>
                        {t.user_phone && <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>{t.user_phone}</div>}
                      </td>
                      <td style={{ padding: '12px 16px', color: COLORS.textFaint, fontFamily: 'monospace', fontSize: '12px' }}>{t.invoice_number ?? '—'}</td>
                      <td style={{ padding: '12px 16px', color: COLORS.textFaint, fontSize: '12px' }}>{t.assigned_to_name ?? 'Unassigned'}</td>
                      <td style={{ padding: '12px 16px', color: COLORS.textFaint, fontSize: '12px', whiteSpace: 'nowrap' }}>{formatRelativeTime(t.created_at)}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <StatusBadge status={STATUS_BADGE_MAP[t.status] ?? 'inactive'} label={t.status.replace('_', ' ')} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {total > pagination.pageSize && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '16px', padding: '0 4px' }}>
          <div style={{ fontSize: '12px', color: COLORS.textFaint }}>{pagination.from}–{pagination.to} of {total} tickets</div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={pagination.goPrev} disabled={!pagination.canPrev} style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: pagination.canPrev ? '#aaa' : COLORS.border, fontSize: '13px', padding: '6px 14px', cursor: pagination.canPrev ? 'pointer' : 'not-allowed' }}>← Prev</button>
            <span style={{ fontSize: '12px', color: COLORS.textFaint, padding: '6px 4px', lineHeight: '1.8' }}>{pagination.page + 1} / {pagination.totalPages}</span>
            <button onClick={pagination.goNext} disabled={!pagination.canNext} style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: pagination.canNext ? '#aaa' : COLORS.border, fontSize: '13px', padding: '6px 14px', cursor: pagination.canNext ? 'pointer' : 'not-allowed' }}>Next →</button>
          </div>
        </div>
      )}

      {selectedId && <TicketDetailPanel ticketId={selectedId} onClose={() => setSelectedId(null)} onUpdated={() => { setSelectedId(null); refresh(); }} />}
    </div>
  );
}
