'use client';

import { useState } from 'react';
import { useCoupons } from '../hooks/useCoupons';
import { CreateCouponPanel } from './CreateCouponPanel';
import StatusBadge from '@/components/shared/StatusBadge';
import { Card, CardContent } from '@/components/ui/card';
import PageHeader from '@/components/layout/PageHeader';
import { Tag } from 'lucide-react';
import { formatDateOnly, formatRupeesShort } from '@/utils/formatters';
import { COLORS } from '@/utils/constants';
import type { Coupon } from '../types/coupon.types';

function discountLabel(c: Coupon): string {
  if (c.discount_type === 'percentage') {
    const base = `${c.discount_value}% off`;
    return c.max_discount_paise ? `${base} (max ${formatRupeesShort(c.max_discount_paise)})` : base;
  }
  return `${formatRupeesShort(c.discount_value)} off`;
}

export function CouponsView() {
  const { coupons, loading, error, filterActive, setFilterActive, deactivatingId, deactivate, refresh } = useCoupons();
  const [showCreate, setShowCreate] = useState(false);

  const isExpired = (c: Coupon) => c.valid_until ? new Date(c.valid_until) < new Date() : false;

  return (
    <div style={{ padding: '32px', maxWidth: '1100px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '24px' }}>
        <PageHeader title="Coupons" description={`${coupons.length} discount code${coupons.length !== 1 ? 's' : ''}`} />
        <button onClick={() => setShowCreate(true)} style={{ background: COLORS.accent, border: 'none', borderRadius: '8px', color: COLORS.text, fontSize: '13px', padding: '9px 18px', cursor: 'pointer', fontWeight: '600', marginTop: '4px' }}>+ Create Coupon</button>
      </div>

      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
        {[['', 'All'], ['true', 'Active'], ['false', 'Inactive']].map(([val, label]) => (
          <button key={val} onClick={() => setFilterActive(val)} style={{ padding: '6px 14px', borderRadius: '6px', fontSize: '12px', cursor: 'pointer', background: filterActive === val ? COLORS.card : 'transparent', border: `1px solid ${filterActive === val ? COLORS.borderLight : '#1a1a1a'}`, color: filterActive === val ? COLORS.text : COLORS.textFaint }}>{label}</button>
        ))}
      </div>

      {error && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px', marginBottom: '16px' }}>{error}</div>}

      <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
        <CardContent style={{ padding: '0' }}>
          {loading ? (
            <div style={{ padding: '48px', textAlign: 'center', color: '#444', fontSize: '13px' }}>Loading coupons…</div>
          ) : coupons.length === 0 ? (
            <div style={{ padding: '60px', textAlign: 'center' }}>
              <Tag size={32} style={{ color: '#333', display: 'block', margin: '0 auto 12px' }} />
              <div style={{ color: COLORS.textFaint, fontSize: '14px', fontWeight: '500', marginBottom: '6px' }}>No coupons found</div>
              <div style={{ color: '#333', fontSize: '12px' }}>Create your first discount code to get started</div>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                  {['Code', 'Discount', 'Min Booking', 'Uses', 'Valid From', 'Valid Until', 'Status', ''].map((h) => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', color: COLORS.textFaint, fontWeight: '500', whiteSpace: 'nowrap', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {coupons.map((c) => {
                  const expired = isExpired(c);
                  return (
                    <tr key={c.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontFamily: 'monospace', fontWeight: '700', color: COLORS.text, fontSize: '14px', letterSpacing: '0.05em' }}>{c.code}</div>
                        {c.description && <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>{c.description}</div>}
                      </td>
                      <td style={{ padding: '12px 16px', color: COLORS.success, fontWeight: '600' }}>{discountLabel(c)}</td>
                      <td style={{ padding: '12px 16px', color: '#666' }}>{c.min_booking_paise > 0 ? formatRupeesShort(c.min_booking_paise) : '—'}</td>
                      <td style={{ padding: '12px 16px', color: '#aaa' }}>
                        <div>{c.current_uses}{c.max_uses ? ` / ${c.max_uses}` : ''}</div>
                        {c.max_uses && (
                          <div style={{ width: '50px', height: '3px', background: '#222', borderRadius: '2px', marginTop: '4px', overflow: 'hidden' }}>
                            <div style={{ width: `${Math.min(100, (c.current_uses / c.max_uses) * 100)}%`, height: '100%', background: COLORS.accent, borderRadius: '2px' }} />
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#666', whiteSpace: 'nowrap' }}>{formatDateOnly(c.valid_from)}</td>
                      <td style={{ padding: '12px 16px', color: expired ? COLORS.dangerText : '#666', whiteSpace: 'nowrap' }}>
                        {c.valid_until ? formatDateOnly(c.valid_until) : '—'}
                        {expired && <div style={{ fontSize: '10px', color: COLORS.dangerText }}>expired</div>}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <StatusBadge status={c.is_active && !expired ? 'active' : 'inactive'} label={expired ? 'expired' : c.is_active ? 'active' : 'inactive'} />
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        {c.is_active && !expired && (
                          <button onClick={() => void deactivate(c.id)} disabled={deactivatingId === c.id}
                            style={{ background: 'none', border: '1px solid #3a1a1a', borderRadius: '5px', color: deactivatingId === c.id ? '#444' : COLORS.dangerText, fontSize: '11px', padding: '4px 10px', cursor: deactivatingId === c.id ? 'not-allowed' : 'pointer' }}>
                            {deactivatingId === c.id ? '…' : 'Deactivate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {showCreate && <CreateCouponPanel onClose={() => setShowCreate(false)} onCreated={refresh} />}
    </div>
  );
}
