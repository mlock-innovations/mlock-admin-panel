'use client';

import { useState, useEffect } from 'react';
import { updateTicket } from '../api/support.api';
import StatusBadge from '@/components/shared/StatusBadge';
import { formatDate } from '@/utils/formatters';
import { COLORS } from '@/utils/constants';
import { STATUSES, PRIORITIES, STATUS_BADGE_MAP, PRIORITY_COLORS, type Ticket } from '../types/support.types';

interface TicketDetailPanelProps {
  ticketId: string;
  onClose: () => void;
  onUpdated: () => void;
}

export function TicketDetailPanel({ ticketId, onClose, onUpdated }: TicketDetailPanelProps) {
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [newPriority, setNewPriority] = useState('');
  const [showResolve, setShowResolve] = useState(false);
  const [resolution, setResolution] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    setLoading(true);
    fetch(`/api/admin/support/${ticketId}`)
      .then((r) => r.json())
      .then((d: Ticket) => { setTicket(d); setNewStatus(d.status); setNewPriority(d.priority); setLoading(false); })
      .catch(() => { setError('Failed to load ticket.'); setLoading(false); });
  }, [ticketId]);

  async function handleUpdate(payload: { status?: string; priority?: string; resolution?: string }) {
    setSaving(true);
    setSaveError('');
    try {
      await updateTicket(ticketId, payload);
      onUpdated();
      onClose();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to update ticket');
      setSaving(false);
    }
  }

  const pc = ticket ? PRIORITY_COLORS[ticket.priority] ?? PRIORITY_COLORS.normal : PRIORITY_COLORS.normal;

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 40, backdropFilter: 'blur(2px)' }} />
      <div style={{ position: 'fixed', top: 0, right: 0, bottom: 0, width: '520px', background: '#111', borderLeft: `1px solid ${COLORS.border}`, zIndex: 50, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, background: '#111', zIndex: 1 }}>
          <div>
            <div style={{ fontSize: '13px', color: COLORS.textFaint, marginBottom: '4px' }}>Support Ticket</div>
            <div style={{ fontSize: '14px', fontWeight: '600', color: COLORS.text, maxWidth: '380px' }}>{ticket?.subject ?? '—'}</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: `1px solid ${COLORS.border}`, color: COLORS.textMuted, borderRadius: '6px', padding: '6px 12px', cursor: 'pointer', fontSize: '13px', flexShrink: 0 }}>Close</button>
        </div>

        <div style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {loading && <div style={{ color: COLORS.textFaint, fontSize: '13px', paddingTop: '32px', textAlign: 'center' }}>Loading…</div>}
          {error && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 14px', fontSize: '13px' }}>{error}</div>}

          {ticket && (
            <>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <StatusBadge status={STATUS_BADGE_MAP[ticket.status] ?? 'inactive'} label={ticket.status.replace('_', ' ')} />
                <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', color: pc.color, background: pc.bg, border: `1px solid ${pc.border}` }}>{ticket.priority}</span>
                <span style={{ fontSize: '11px', color: '#444', marginLeft: 'auto' }}>{formatDate(ticket.created_at)}</span>
              </div>

              {([
                ['User', ticket.user_name ?? '—'], ['Phone', ticket.user_phone ?? '—'],
                ['Invoice', ticket.invoice_number ?? '—'], ['Booking Status', ticket.booking_status ?? '—'],
                ['Assigned To', ticket.assigned_to_name ?? 'Unassigned'],
                ['Created', formatDate(ticket.created_at)], ['Updated', formatDate(ticket.updated_at)],
              ] as [string, string][]).map(([label, value]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #1a1a1a' }}>
                  <span style={{ fontSize: '12px', color: COLORS.textFaint }}>{label}</span>
                  <span style={{ fontSize: '13px', color: '#ccc', textAlign: 'right', maxWidth: '300px' }}>{value}</span>
                </div>
              ))}

              <div style={{ background: '#0d0d0d', border: '1px solid #1e1e1e', borderRadius: '8px', padding: '14px' }}>
                <div style={{ fontSize: '11px', color: '#444', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Description</div>
                <div style={{ fontSize: '13px', color: '#aaa', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>{ticket.description}</div>
              </div>

              {ticket.resolution && (
                <div style={{ background: '#071407', border: '1px solid #1a3a1a', borderRadius: '8px', padding: '14px' }}>
                  <div style={{ fontSize: '11px', color: COLORS.success, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Resolution</div>
                  <div style={{ fontSize: '13px', color: '#aaa', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>{ticket.resolution}</div>
                  {ticket.resolved_at && <div style={{ fontSize: '11px', color: '#444', marginTop: '6px' }}>Resolved {formatDate(ticket.resolved_at)}</div>}
                </div>
              )}

              {saveError && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '10px 14px', fontSize: '13px' }}>{saveError}</div>}

              {!['resolved', 'closed'].includes(ticket.status) && (
                <div style={{ paddingTop: '8px', borderTop: '1px solid #1a1a1a' }}>
                  <div style={{ fontSize: '12px', color: COLORS.textFaint, marginBottom: '10px' }}>Update Status</div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
                    {STATUSES.filter((s) => s !== ticket.status).map((s) => (
                      <button key={s} onClick={() => setNewStatus(s)} style={{ padding: '6px 12px', borderRadius: '6px', fontSize: '12px', cursor: 'pointer', background: newStatus === s ? COLORS.accent : COLORS.card, border: `1px solid ${newStatus === s ? COLORS.accent : COLORS.borderLight}`, color: newStatus === s ? COLORS.text : '#666' }}>{s.replace('_', ' ')}</button>
                    ))}
                  </div>
                  <div style={{ fontSize: '12px', color: COLORS.textFaint, marginBottom: '8px' }}>Priority</div>
                  <div style={{ display: 'flex', gap: '6px', marginBottom: '16px' }}>
                    {PRIORITIES.map((p) => {
                      const pc2 = PRIORITY_COLORS[p];
                      return (
                        <button key={p} onClick={() => setNewPriority(p)} style={{ padding: '6px 12px', borderRadius: '6px', fontSize: '12px', cursor: 'pointer', background: newPriority === p ? pc2.bg : COLORS.card, border: `1px solid ${newPriority === p ? pc2.color : COLORS.borderLight}`, color: newPriority === p ? pc2.color : COLORS.textFaint }}>{p}</button>
                      );
                    })}
                  </div>
                  {!showResolve ? (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => void handleUpdate({ status: newStatus, priority: newPriority })} disabled={saving || (newStatus === ticket.status && newPriority === ticket.priority)}
                        style={{ flex: 1, padding: '9px', borderRadius: '7px', fontSize: '13px', fontWeight: '600', background: saving ? '#0a1420' : COLORS.accent, border: 'none', color: saving ? COLORS.textFaint : COLORS.text, cursor: saving ? 'not-allowed' : 'pointer' }}>
                        {saving ? 'Saving…' : 'Save Changes'}
                      </button>
                      <button onClick={() => setShowResolve(true)} style={{ padding: '9px 14px', borderRadius: '7px', fontSize: '13px', background: '#071407', border: '1px solid #1a3a1a', color: COLORS.success, cursor: 'pointer' }}>Resolve</button>
                    </div>
                  ) : (
                    <div>
                      <div style={{ fontSize: '12px', color: COLORS.textFaint, marginBottom: '6px' }}>Resolution note</div>
                      <textarea value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="Describe how the issue was resolved…" rows={4}
                        style={{ width: '100%', background: COLORS.bg, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: COLORS.text, fontSize: '13px', padding: '10px', resize: 'vertical', boxSizing: 'border-box', outline: 'none', fontFamily: 'inherit' }} />
                      <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                        <button onClick={() => setShowResolve(false)} style={{ flex: 1, padding: '9px', borderRadius: '7px', fontSize: '13px', background: 'none', border: `1px solid ${COLORS.border}`, color: COLORS.textMuted, cursor: 'pointer' }}>Back</button>
                        <button onClick={() => void handleUpdate({ status: 'resolved', priority: newPriority, resolution: resolution.trim() })} disabled={saving || !resolution.trim()}
                          style={{ flex: 2, padding: '9px', borderRadius: '7px', fontSize: '13px', fontWeight: '600', background: saving ? '#071407' : '#0a2a0a', border: '1px solid #1a3a1a', color: saving ? '#444' : COLORS.success, cursor: saving ? 'not-allowed' : 'pointer' }}>
                          {saving ? 'Resolving…' : 'Mark Resolved'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
