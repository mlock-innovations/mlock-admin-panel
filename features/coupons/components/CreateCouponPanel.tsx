'use client';

import { useState } from 'react';
import { createCoupon } from '../api/coupons.api';
import { COLORS } from '@/utils/constants';
import type { CreateCouponForm } from '../types/coupon.types';

const EMPTY_FORM: CreateCouponForm = {
  code: '', description: '', discountType: 'flat',
  discountValue: '', maxDiscountPaise: '', minBookingPaise: '',
  maxUses: '', maxUsesPerUser: '1', validFrom: '', validUntil: '',
};

interface CreateCouponPanelProps {
  onClose: () => void;
  onCreated: () => void;
}

export function CreateCouponPanel({ onClose, onCreated }: CreateCouponPanelProps) {
  const [form, setForm] = useState<CreateCouponForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function set(field: keyof CreateCouponForm, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit() {
    if (!form.code.trim()) { setError('Coupon code is required.'); return; }
    if (!form.discountValue || isNaN(Number(form.discountValue))) { setError('Discount value is required.'); return; }
    if (!form.validFrom) { setError('Valid from date is required.'); return; }
    setSaving(true);
    setError('');
    try {
      await createCoupon({
        code: form.code.trim().toUpperCase(),
        discountType: form.discountType,
        discountValue: form.discountType === 'flat' ? Math.round(parseFloat(form.discountValue) * 100) : parseInt(form.discountValue, 10),
        minBookingPaise: form.minBookingPaise ? Math.round(parseFloat(form.minBookingPaise) * 100) : 0,
        maxUsesPerUser: parseInt(form.maxUsesPerUser, 10) || 1,
        validFrom: new Date(form.validFrom).toISOString(),
        ...(form.description.trim() && { description: form.description.trim() }),
        ...(form.maxDiscountPaise && { maxDiscountPaise: Math.round(parseFloat(form.maxDiscountPaise) * 100) }),
        ...(form.maxUses && { maxUses: parseInt(form.maxUses, 10) }),
        ...(form.validUntil && { validUntil: new Date(form.validUntil).toISOString() }),
      });
      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create coupon');
      setSaving(false);
    }
  }

  const inputStyle = { width: '100%', background: COLORS.bg, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: COLORS.text, fontSize: '13px', padding: '8px 10px', outline: 'none', boxSizing: 'border-box' as const, fontFamily: 'inherit' };
  const labelStyle = { fontSize: '11px', color: COLORS.textFaint, display: 'block', marginBottom: '5px', textTransform: 'uppercase' as const, letterSpacing: '0.05em' };

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 40, backdropFilter: 'blur(2px)' }} />
      <div style={{ position: 'fixed', top: 0, right: 0, bottom: 0, width: '480px', background: '#111', borderLeft: `1px solid ${COLORS.border}`, zIndex: 50, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, background: '#111', zIndex: 1 }}>
          <div>
            <div style={{ fontSize: '13px', color: COLORS.textFaint, marginBottom: '4px' }}>New Coupon</div>
            <div style={{ fontSize: '15px', fontWeight: '600', color: COLORS.text }}>Create Discount Code</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: `1px solid ${COLORS.border}`, color: COLORS.textMuted, borderRadius: '6px', padding: '6px 12px', cursor: 'pointer', fontSize: '13px' }}>Cancel</button>
        </div>
        <div style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {error && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '10px 14px', fontSize: '13px' }}>{error}</div>}

          <div><label style={labelStyle}>Coupon Code *</label>
            <input value={form.code} onChange={(e) => set('code', e.target.value.toUpperCase())} placeholder="e.g. SAVE20" style={{ ...inputStyle, fontFamily: 'monospace', fontWeight: '600', letterSpacing: '0.05em' }} /></div>

          <div><label style={labelStyle}>Description</label>
            <input value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Optional description" style={inputStyle} /></div>

          <div><label style={labelStyle}>Discount Type *</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              {(['flat', 'percentage'] as const).map((t) => (
                <button key={t} onClick={() => set('discountType', t)} style={{ flex: 1, padding: '8px', borderRadius: '6px', fontSize: '13px', cursor: 'pointer', background: form.discountType === t ? COLORS.accent : COLORS.card, border: `1px solid ${form.discountType === t ? COLORS.accent : COLORS.borderLight}`, color: form.discountType === t ? COLORS.text : COLORS.textMuted }}>
                  {t === 'flat' ? 'Flat Amount (₹)' : 'Percentage (%)'}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div><label style={labelStyle}>{form.discountType === 'flat' ? 'Amount (₹) *' : 'Percentage (%) *'}</label>
              <input type="number" value={form.discountValue} onChange={(e) => set('discountValue', e.target.value)} placeholder={form.discountType === 'flat' ? '50' : '20'} style={inputStyle} /></div>
            {form.discountType === 'percentage' && (
              <div><label style={labelStyle}>Max Discount (₹)</label>
                <input type="number" value={form.maxDiscountPaise} onChange={(e) => set('maxDiscountPaise', e.target.value)} placeholder="100" style={inputStyle} /></div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div><label style={labelStyle}>Min Booking (₹)</label>
              <input type="number" value={form.minBookingPaise} onChange={(e) => set('minBookingPaise', e.target.value)} placeholder="0" style={inputStyle} /></div>
            <div><label style={labelStyle}>Max Uses per User</label>
              <input type="number" value={form.maxUsesPerUser} onChange={(e) => set('maxUsesPerUser', e.target.value)} placeholder="1" style={inputStyle} /></div>
          </div>

          <div><label style={labelStyle}>Total Max Uses (blank = unlimited)</label>
            <input type="number" value={form.maxUses} onChange={(e) => set('maxUses', e.target.value)} placeholder="Unlimited" style={inputStyle} /></div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div><label style={labelStyle}>Valid From *</label>
              <input type="datetime-local" value={form.validFrom} onChange={(e) => set('validFrom', e.target.value)} style={{ ...inputStyle, colorScheme: 'dark' }} /></div>
            <div><label style={labelStyle}>Valid Until (optional)</label>
              <input type="datetime-local" value={form.validUntil} onChange={(e) => set('validUntil', e.target.value)} style={{ ...inputStyle, colorScheme: 'dark' }} /></div>
          </div>

          {form.code && form.discountValue && (
            <div style={{ background: '#0a1a0a', border: '1px solid #1a3a1a', borderRadius: '8px', padding: '14px' }}>
              <div style={{ fontSize: '11px', color: COLORS.textFaint, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Preview</div>
              <div style={{ fontFamily: 'monospace', fontSize: '18px', fontWeight: '700', color: COLORS.success, letterSpacing: '0.1em' }}>{form.code}</div>
              <div style={{ fontSize: '13px', color: '#aaa', marginTop: '4px' }}>
                {form.discountType === 'flat' ? `₹${form.discountValue} off` : `${form.discountValue}% off${form.maxDiscountPaise ? ` (max ₹${form.maxDiscountPaise})` : ''}`}
                {form.minBookingPaise ? ` on bookings above ₹${form.minBookingPaise}` : ''}
              </div>
            </div>
          )}

          <button onClick={() => void handleSubmit()} disabled={saving} style={{ width: '100%', padding: '12px', borderRadius: '8px', marginTop: '8px', background: saving ? '#0a1a2a' : COLORS.accent, border: 'none', color: saving ? COLORS.textFaint : COLORS.text, fontSize: '14px', fontWeight: '600', cursor: saving ? 'not-allowed' : 'pointer' }}>
            {saving ? 'Creating…' : 'Create Coupon'}
          </button>
        </div>
      </div>
    </>
  );
}
