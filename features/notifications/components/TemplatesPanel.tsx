'use client';

import { useState } from 'react';
import { Plus, Trash2, Send } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useTemplates } from '../hooks/useTemplates';
import { CATEGORY_COLORS } from '../types/template.types';
import type { NotificationTemplate, CreateTemplateInput } from '../types/template.types';
import { CHANNEL_COLORS } from '../types/notification.types';
import { COLORS } from '@/utils/constants';

interface TemplatesPanelProps {
  onUse: (template: NotificationTemplate) => void;
}

const EMPTY_FORM: CreateTemplateInput = {
  name: '', title: '', body: '', subject: '', channel: 'push', category: 'operational',
};

export function TemplatesPanel({ onUse }: TemplatesPanelProps) {
  const { templates, loading, error, creating, create, remove } = useTemplates();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<CreateTemplateInput>(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  function setField(field: keyof CreateTemplateInput, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleCreate() {
    if (!form.name.trim()) { setFormError('Template name is required.'); return; }
    if (!form.title.trim()) { setFormError('Title is required.'); return; }
    if (!form.body.trim()) { setFormError('Message body is required.'); return; }
    setFormError('');
    const ok = await create(form);
    if (ok) { setForm(EMPTY_FORM); setShowForm(false); }
    else setFormError('Failed to save template.');
  }

  const inputStyle = {
    width: '100%', background: COLORS.bg, border: `1px solid ${COLORS.borderLight}`,
    borderRadius: '6px', color: COLORS.text, fontSize: '13px', padding: '8px 10px',
    outline: 'none', boxSizing: 'border-box' as const, fontFamily: 'inherit',
  };
  const labelStyle = {
    fontSize: '11px', color: COLORS.textFaint, display: 'block',
    marginBottom: '5px', textTransform: 'uppercase' as const, letterSpacing: '0.05em',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: '13px', color: COLORS.textFaint }}>
          {templates.length} template{templates.length !== 1 ? 's' : ''} saved
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            padding: '7px 14px', borderRadius: '6px',
            background: showForm ? COLORS.card : COLORS.accent,
            border: `1px solid ${showForm ? COLORS.border : 'transparent'}`,
            color: COLORS.text, fontSize: '13px', fontWeight: '600', cursor: 'pointer',
          }}
        >
          <Plus size={13} /> {showForm ? 'Cancel' : 'New Template'}
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.accent}` }}>
          <CardHeader>
            <CardTitle style={{ fontSize: '14px', fontWeight: '600', color: COLORS.text }}>New Template</CardTitle>
          </CardHeader>
          <CardContent>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {formError && (
                <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '6px', padding: '10px 12px', fontSize: '13px' }}>
                  {formError}
                </div>
              )}
              <div><label style={labelStyle}>Template Name</label>
                <input value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="e.g. Locker Expiry Warning" style={inputStyle} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div><label style={labelStyle}>Channel</label>
                  <select value={form.channel} onChange={(e) => setField('channel', e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }}>
                    <option value="push">Push</option>
                    <option value="sms">SMS</option>
                    <option value="email">Email</option>
                  </select>
                </div>
                <div><label style={labelStyle}>Category</label>
                  <select value={form.category} onChange={(e) => setField('category', e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }}>
                    <option value="operational">Operational</option>
                    <option value="marketing">Marketing</option>
                    <option value="alert">Alert</option>
                    <option value="offer">Offer</option>
                  </select>
                </div>
              </div>
              <div><label style={labelStyle}>Title</label>
                <input value={form.title} onChange={(e) => setField('title', e.target.value)} placeholder="Notification title" style={inputStyle} />
              </div>
              {form.channel === 'email' && (
                <div><label style={labelStyle}>Email Subject <span style={{ color: COLORS.textFaint, textTransform: 'none', fontSize: '10px' }}>(optional — uses title if blank)</span></label>
                  <input value={form.subject ?? ''} onChange={(e) => setField('subject', e.target.value)} placeholder="e.g. Your booking is confirmed" style={inputStyle} /></div>
              )}
              <div><label style={labelStyle}>Message Body</label>
                <textarea value={form.body} onChange={(e) => setField('body', e.target.value)} placeholder="Use {{station}} or {{locker}} as placeholders" rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
              </div>
              <button onClick={() => void handleCreate()} disabled={creating} style={{ padding: '9px 18px', borderRadius: '6px', background: creating ? '#1a1a1a' : COLORS.accent, border: 'none', color: creating ? COLORS.textFaint : COLORS.text, fontSize: '13px', fontWeight: '600', cursor: creating ? 'not-allowed' : 'pointer', alignSelf: 'flex-start' }}>
                {creating ? 'Saving…' : 'Save Template'}
              </button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error */}
      {error && (
        <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '6px', padding: '10px 12px', fontSize: '13px' }}>{error}</div>
      )}

      {/* Template list */}
      {loading ? (
        <div style={{ color: COLORS.textFaint, fontSize: '13px' }}>Loading templates…</div>
      ) : templates.length === 0 ? (
        <div style={{ color: COLORS.textFaint, fontSize: '13px' }}>No templates yet. Create one above.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {templates.map((t) => {
            const catColors = CATEGORY_COLORS[t.category] ?? CATEGORY_COLORS.operational;
            const chColors = CHANNEL_COLORS[t.channel] ?? { color: '#aaa', bg: '#1a1a1a', border: '#333' };
            return (
              <Card key={t.id} style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
                <CardContent style={{ padding: '14px 16px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '13px', fontWeight: '600', color: COLORS.text }}>{t.name}</span>
                        <Badge style={{ background: catColors.bg, color: catColors.color, border: `1px solid ${catColors.border}`, fontSize: '10px', textTransform: 'uppercase' }}>{t.category}</Badge>
                        <Badge style={{ background: chColors.bg, color: chColors.color, border: `1px solid ${chColors.border}`, fontSize: '10px', textTransform: 'uppercase' }}>{t.channel}</Badge>
                      </div>
                      <div style={{ fontSize: '13px', color: COLORS.textMuted, fontWeight: '500', marginBottom: '3px' }}>{t.title}</div>
                      <div style={{ fontSize: '12px', color: COLORS.textFaint, lineHeight: '1.4', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.body}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                      <button
                        onClick={() => onUse(t)}
                        style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 12px', borderRadius: '6px', background: '#0a1420', border: `1px solid ${COLORS.accent}`, color: COLORS.accent, fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                      >
                        <Send size={12} /> Use
                      </button>
                      <button
                        onClick={() => void remove(t.id)}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '6px', background: 'transparent', border: `1px solid ${COLORS.border}`, color: COLORS.textFaint, cursor: 'pointer' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
