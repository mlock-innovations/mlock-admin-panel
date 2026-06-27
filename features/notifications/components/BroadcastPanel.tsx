'use client';

import { useState } from 'react';
import { sendBroadcast } from '../api/notifications.api';
import { Bell } from 'lucide-react';
import { COLORS } from '@/utils/constants';
import { CHANNEL_COLORS, type BroadcastForm } from '../types/notification.types';
import { UserSearchInput } from './UserSearchInput';

const EMPTY_FORM: BroadcastForm = { title: '', body: '', audience: 'all', specificUserIds: '', channel: 'push', subject: '' };

interface BroadcastPanelProps {
  onClose: () => void;
  initialForm?: Partial<BroadcastForm>;
}

export function BroadcastPanel({ onClose, initialForm }: BroadcastPanelProps) {
  const [form, setForm] = useState<BroadcastForm>({ ...EMPTY_FORM, ...initialForm });
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  function set(field: keyof BroadcastForm, value: string) { setForm((f) => ({ ...f, [field]: value })); }

  async function handleSend() {
    if (!form.title.trim()) { setResult({ type: 'error', message: 'Title is required.' }); return; }
    if (!form.body.trim()) { setResult({ type: 'error', message: 'Message body is required.' }); return; }
    setSending(true);
    setResult(null);
    try {
      const payload = {
        title: form.title.trim(), body: form.body.trim(),
        channel: form.channel, audience: form.audience,
        ...(form.channel === 'email' && { subject: form.subject.trim() || form.title.trim() }),
        ...(form.audience === 'specific' && form.specificUserIds.trim() && {
          userIds: form.specificUserIds.split(',').map((s) => s.trim()).filter(Boolean),
        }),
      };
      const { status } = await sendBroadcast(payload);
      if (status === 501) {
        setResult({ type: 'info', message: 'Broadcast is not yet active — FCM/Twilio credentials need to be configured first.' });
      } else if (status >= 400) {
        setResult({ type: 'error', message: 'Failed to send broadcast.' });
      } else {
        setResult({ type: 'success', message: 'Broadcast sent successfully.' });
        setForm(EMPTY_FORM);
      }
    } catch {
      setResult({ type: 'error', message: 'Network error. Please try again.' });
    } finally {
      setSending(false);
    }
  }

  const inputStyle = { width: '100%', background: COLORS.bg, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: COLORS.text, fontSize: '13px', padding: '8px 10px', outline: 'none', boxSizing: 'border-box' as const, fontFamily: 'inherit' };
  const labelStyle = { fontSize: '11px', color: COLORS.textFaint, display: 'block', marginBottom: '5px', textTransform: 'uppercase' as const, letterSpacing: '0.05em' };

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 40, backdropFilter: 'blur(2px)' }} />
      <div style={{ position: 'fixed', top: 0, right: 0, bottom: 0, width: '500px', background: '#111', borderLeft: `1px solid ${COLORS.border}`, zIndex: 50, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, background: '#111', zIndex: 1 }}>
          <div>
            <div style={{ fontSize: '13px', color: COLORS.textFaint, marginBottom: '4px' }}>Broadcast</div>
            <div style={{ fontSize: '15px', fontWeight: '600', color: COLORS.text }}>Send Notification</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: `1px solid ${COLORS.border}`, color: COLORS.textMuted, borderRadius: '6px', padding: '6px 12px', cursor: 'pointer', fontSize: '13px' }}>Cancel</button>
        </div>
        <div style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {result && (
            <div style={{ background: result.type === 'success' ? '#0a1a0a' : result.type === 'info' ? '#0a1420' : COLORS.dangerBg, border: `1px solid ${result.type === 'success' ? '#1a3a1a' : result.type === 'info' ? '#0a2a4a' : COLORS.dangerBorder}`, color: result.type === 'success' ? COLORS.success : result.type === 'info' ? COLORS.accent : COLORS.dangerText, borderRadius: '8px', padding: '12px 14px', fontSize: '13px', lineHeight: '1.5' }}>
              {result.message}
            </div>
          )}

          <div><label style={labelStyle}>Channel</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
              {(['push', 'sms', 'email'] as const).map((ch) => {
                const colors = CHANNEL_COLORS[ch];
                return (
                  <button key={ch} onClick={() => set('channel', ch)} style={{ padding: '10px 8px', borderRadius: '8px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.05em', background: form.channel === ch ? colors.bg : '#0d0d0d', border: `1px solid ${form.channel === ch ? colors.color : '#1e1e1e'}`, color: form.channel === ch ? colors.color : '#444' }}>{ch}</button>
                );
              })}
            </div>
          </div>

          <div><label style={labelStyle}>Audience</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {([['all', 'All Users', 'Send to every registered user'], ['active_bookings', 'Active Bookings', 'Users with a booking in progress'], ['specific', 'Specific Users', 'Enter user IDs manually']] as const).map(([val, label, desc]) => (
                <div key={val} onClick={() => set('audience', val)} style={{ padding: '12px 14px', borderRadius: '8px', cursor: 'pointer', background: form.audience === val ? '#0a1420' : '#0d0d0d', border: `1px solid ${form.audience === val ? COLORS.accent : '#1e1e1e'}`, display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '14px', height: '14px', borderRadius: '50%', flexShrink: 0, border: `2px solid ${form.audience === val ? COLORS.accent : '#333'}`, background: form.audience === val ? COLORS.accent : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {form.audience === val && <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#fff' }} />}
                  </div>
                  <div>
                    <div style={{ fontSize: '13px', color: form.audience === val ? COLORS.text : '#666', fontWeight: '500' }}>{label}</div>
                    <div style={{ fontSize: '11px', color: '#444', marginTop: '2px' }}>{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {form.audience === 'specific' && (
            <div>
              <label style={labelStyle}>Search Users</label>
              <UserSearchInput
                selectedUserIds={form.specificUserIds ? form.specificUserIds.split(',').filter(Boolean) : []}
                onChange={(ids) => set('specificUserIds', ids.join(','))}
              />
            </div>
          )}

          <div><label style={labelStyle}>Title *</label>
            <input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. New feature available" style={inputStyle} /></div>

          {form.channel === 'email' && (
            <div><label style={labelStyle}>Email Subject <span style={{ color: COLORS.textFaint }}>(optional — uses title if blank)</span></label>
              <input value={form.subject} onChange={(e) => set('subject', e.target.value)} placeholder="e.g. Exciting news from MLock" style={inputStyle} /></div>
          )}

          <div><label style={labelStyle}>Message *</label>
            <textarea value={form.body} onChange={(e) => set('body', e.target.value)} placeholder="Write your notification message here…" rows={4} style={{ ...inputStyle, resize: 'vertical' }} />
            <div style={{ fontSize: '11px', color: form.body.length > 160 ? COLORS.warning : '#444', marginTop: '4px', textAlign: 'right' }}>{form.body.length} chars {form.channel === 'sms' && '(SMS: 160 char limit)'}</div>
          </div>

          {(form.title || form.body) && (
            <div style={{ background: '#0d0d0d', border: '1px solid #1e1e1e', borderRadius: '10px', padding: '16px' }}>
              <div style={{ fontSize: '11px', color: '#444', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Preview</div>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: CHANNEL_COLORS[form.channel]?.bg ?? '#1a1a1a', border: `1px solid ${CHANNEL_COLORS[form.channel]?.border ?? '#333'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Bell size={16} style={{ color: CHANNEL_COLORS[form.channel]?.color ?? '#aaa' }} />
                </div>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: '600', color: COLORS.text, marginBottom: '3px' }}>{form.title || 'Notification Title'}</div>
                  <div style={{ fontSize: '12px', color: '#666', lineHeight: '1.4' }}>{form.body || 'Your message will appear here'}</div>
                </div>
              </div>
            </div>
          )}

          <button onClick={() => void handleSend()} disabled={sending} style={{ width: '100%', padding: '13px', borderRadius: '8px', marginTop: '4px', background: sending ? '#0a1420' : COLORS.accent, border: 'none', color: sending ? COLORS.textFaint : COLORS.text, fontSize: '14px', fontWeight: '600', cursor: sending ? 'not-allowed' : 'pointer' }}>
            {sending ? 'Sending…' : `Send to ${form.audience === 'all' ? 'All Users' : form.audience === 'active_bookings' ? 'Active Bookings' : 'Selected Users'}`}
          </button>
        </div>
      </div>
    </>
  );
}
