'use client';

import { useState } from 'react';
import { useAuditLog } from '../hooks/useAuditLog';
import { AuditDetailPanel } from './AuditDetailPanel';
import { Card, CardContent } from '@/components/ui/card';
import PageHeader from '@/components/layout/PageHeader';
import { ScrollText } from 'lucide-react';
import { formatDate } from '@/utils/formatters';
import { COLORS } from '@/utils/constants';
import { ENTITY_TYPES, getActionColor, type AuditEntry } from '../types/audit.types';

export function AuditView() {
  const { entries, total, loading, error, entityTypeFilter, setFilter, pagination } = useAuditLog();
  const [selectedEntry, setSelectedEntry] = useState<AuditEntry | null>(null);

  return (
    <div style={{ padding: '32px', maxWidth: '1300px' }}>
      <PageHeader title="Audit Log" description={total > 0 ? `${total} recorded action${total !== 1 ? 's' : ''}` : 'Every significant admin action recorded'} />

      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', marginBottom: '20px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Entity Type</label>
          <select value={entityTypeFilter} onChange={(e) => setFilter(e.target.value)}
            style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: entityTypeFilter ? COLORS.text : COLORS.textFaint, fontSize: '13px', padding: '7px 10px', outline: 'none', cursor: 'pointer' }}>
            <option value="">All entities</option>
            {ENTITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        {entityTypeFilter && (
          <button onClick={() => setFilter('')} style={{ background: 'none', border: `1px solid ${COLORS.border}`, borderRadius: '6px', color: COLORS.textMuted, fontSize: '13px', padding: '8px 12px', cursor: 'pointer' }}>Clear</button>
        )}
      </div>

      {error && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px', marginBottom: '16px' }}>{error}</div>}

      <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
        <CardContent style={{ padding: '0' }}>
          {loading ? (
            <div style={{ padding: '48px', textAlign: 'center', color: '#444', fontSize: '13px' }}>Loading audit log…</div>
          ) : entries.length === 0 ? (
            <div style={{ padding: '60px', textAlign: 'center' }}>
              <ScrollText size={32} style={{ color: '#333', display: 'block', margin: '0 auto 12px' }} />
              <div style={{ color: COLORS.textFaint, fontSize: '14px', fontWeight: '500', marginBottom: '6px' }}>No audit entries yet</div>
              <div style={{ color: '#333', fontSize: '12px' }}>Admin actions will be recorded here automatically</div>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                  {['Time', 'Admin', 'Action', 'Entity', 'Entity ID', 'IP', 'Changes'].map((h) => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', color: COLORS.textFaint, fontWeight: '500', whiteSpace: 'nowrap', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => {
                  const isSelected = selectedEntry?.id === e.id;
                  return (
                    <tr key={e.id} onClick={() => setSelectedEntry(e.id === selectedEntry?.id ? null : e)}
                      style={{ borderBottom: '1px solid #1a1a1a', cursor: 'pointer', background: isSelected ? '#1e1e1e' : 'transparent', transition: 'background 0.1s' }}
                      onMouseEnter={(el) => { if (!isSelected) (el.currentTarget as HTMLTableRowElement).style.background = COLORS.card; }}
                      onMouseLeave={(el) => { if (!isSelected) (el.currentTarget as HTMLTableRowElement).style.background = 'transparent'; }}>
                      <td style={{ padding: '12px 16px', color: COLORS.textFaint, fontSize: '12px', whiteSpace: 'nowrap' }}>{formatDate(e.created_at)}</td>
                      <td style={{ padding: '12px 16px', color: '#aaa', fontSize: '12px' }}>{e.admin_name ?? `${e.admin_id.slice(0, 8)}…`}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ fontFamily: 'monospace', fontSize: '11px', color: getActionColor(e.action), fontWeight: '600' }}>{e.action}</span>
                      </td>
                      <td style={{ padding: '12px 16px', color: '#666', fontSize: '12px' }}>{e.entity_type ?? '—'}</td>
                      <td style={{ padding: '12px 16px', color: '#444', fontFamily: 'monospace', fontSize: '11px' }}>{e.entity_id ? `${e.entity_id.slice(0, 8)}…` : '—'}</td>
                      <td style={{ padding: '12px 16px', color: '#444', fontSize: '12px' }}>{e.ip_address ?? '—'}</td>
                      <td style={{ padding: '12px 16px', fontSize: '11px', color: '#444', maxWidth: '180px' }}>
                        {e.after_data ? <span style={{ color: '#333' }}>{JSON.stringify(e.after_data).slice(0, 50)}{JSON.stringify(e.after_data).length > 50 ? '…' : ''}</span> : '—'}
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
          <div style={{ fontSize: '12px', color: COLORS.textFaint }}>{pagination.from}–{pagination.to} of {total} entries</div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={pagination.goPrev} disabled={!pagination.canPrev} style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: pagination.canPrev ? '#aaa' : COLORS.border, fontSize: '13px', padding: '6px 14px', cursor: pagination.canPrev ? 'pointer' : 'not-allowed' }}>← Prev</button>
            <span style={{ fontSize: '12px', color: COLORS.textFaint, padding: '6px 4px', lineHeight: '1.8' }}>{pagination.page + 1} / {pagination.totalPages}</span>
            <button onClick={pagination.goNext} disabled={!pagination.canNext} style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: pagination.canNext ? '#aaa' : COLORS.border, fontSize: '13px', padding: '6px 14px', cursor: pagination.canNext ? 'pointer' : 'not-allowed' }}>Next →</button>
          </div>
        </div>
      )}

      {selectedEntry && <AuditDetailPanel entry={selectedEntry} onClose={() => setSelectedEntry(null)} />}
    </div>
  );
}
