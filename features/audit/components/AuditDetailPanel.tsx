'use client';

import { formatDate } from '@/utils/formatters';
import { COLORS } from '@/utils/constants';
import { getActionColor, type AuditEntry } from '../types/audit.types';

interface AuditDetailPanelProps {
  entry: AuditEntry;
  onClose: () => void;
}

export function AuditDetailPanel({ entry, onClose }: AuditDetailPanelProps) {
  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 40, backdropFilter: 'blur(2px)' }} />
      <div style={{ position: 'fixed', top: 0, right: 0, bottom: 0, width: '520px', background: '#111', borderLeft: `1px solid ${COLORS.border}`, zIndex: 50, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, background: '#111', zIndex: 1 }}>
          <div>
            <div style={{ fontSize: '13px', color: COLORS.textFaint, marginBottom: '4px' }}>Audit Entry</div>
            <div style={{ fontFamily: 'monospace', fontSize: '13px', color: getActionColor(entry.action), fontWeight: '600' }}>{entry.action}</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: `1px solid ${COLORS.border}`, color: COLORS.textMuted, borderRadius: '6px', padding: '6px 12px', cursor: 'pointer', fontSize: '13px' }}>Close</button>
        </div>

        <div style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {([
            ['Admin', entry.admin_name ?? entry.admin_id],
            ['Time', formatDate(entry.created_at)],
            ['Entity Type', entry.entity_type ?? '—'],
            ['Entity ID', entry.entity_id ?? '—'],
            ['IP Address', entry.ip_address ?? '—'],
          ] as [string, string][]).map(([label, value]) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #1a1a1a' }}>
              <span style={{ fontSize: '12px', color: COLORS.textFaint }}>{label}</span>
              <span style={{ fontSize: '13px', color: '#ccc', textAlign: 'right', maxWidth: '320px', fontFamily: label === 'Entity ID' || label === 'IP Address' ? 'monospace' : 'inherit', wordBreak: 'break-all' }}>{value}</span>
            </div>
          ))}

          {entry.before_data && (
            <div>
              <div style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Before</div>
              <pre style={{ background: '#0d0d0d', border: '1px solid #1e1e1e', borderRadius: '8px', padding: '14px', fontSize: '11px', color: COLORS.dangerText, overflow: 'auto', margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                {JSON.stringify(entry.before_data, null, 2)}
              </pre>
            </div>
          )}

          {entry.after_data && (
            <div>
              <div style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>After</div>
              <pre style={{ background: '#0d0d0d', border: '1px solid #1e1e1e', borderRadius: '8px', padding: '14px', fontSize: '11px', color: COLORS.success, overflow: 'auto', margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                {JSON.stringify(entry.after_data, null, 2)}
              </pre>
            </div>
          )}

          {!entry.before_data && !entry.after_data && (
            <div style={{ color: '#444', fontSize: '13px', textAlign: 'center', paddingTop: '20px' }}>No state changes recorded for this action.</div>
          )}
        </div>
      </div>
    </>
  );
}
