'use client';

import { useRevenue } from '../hooks/useRevenue';
import PageHeader from '@/components/layout/PageHeader';
import RevenueChartsComponent from '@/components/revenue/RevenueCharts';
import { PRESET_RANGES, INTERVALS } from '../types/revenue.types';
import { COLORS } from '@/utils/constants';

export function RevenueView() {
  const { data, loading, error, filters, activePreset, applyPreset, setIntervalVal, setFromDate, setToDate } = useRevenue();

  return (
    <div style={{ padding: '32px', maxWidth: '1400px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <PageHeader title="Revenue" description="Financial performance and booking analytics" />
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          {PRESET_RANGES.map((p) => (
            <button key={p.days} onClick={() => applyPreset(p.days)} style={{
              padding: '6px 14px', borderRadius: '6px', fontSize: '12px', fontWeight: '500',
              background: activePreset === p.days ? COLORS.accent : COLORS.card,
              border: `1px solid ${activePreset === p.days ? COLORS.accent : COLORS.borderLight}`,
              color: activePreset === p.days ? COLORS.text : COLORS.textMuted, cursor: 'pointer',
            }}>{p.label}</button>
          ))}
          <div style={{ width: '1px', height: '20px', background: COLORS.borderLight }} />
          <input type="date" value={filters.fromDate} onChange={(e) => setFromDate(e.target.value)}
            style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: filters.fromDate ? COLORS.text : COLORS.textFaint, fontSize: '12px', padding: '6px 8px', outline: 'none', colorScheme: 'dark' }} />
          <span style={{ color: '#333', fontSize: '12px' }}>→</span>
          <input type="date" value={filters.toDate} onChange={(e) => setToDate(e.target.value)}
            style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: filters.toDate ? COLORS.text : COLORS.textFaint, fontSize: '12px', padding: '6px 8px', outline: 'none', colorScheme: 'dark' }} />
          <div style={{ width: '1px', height: '20px', background: COLORS.borderLight }} />
          <select value={filters.interval} onChange={(e) => setIntervalVal(e.target.value)}
            style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: '#aaa', fontSize: '12px', padding: '6px 8px', outline: 'none', cursor: 'pointer' }}>
            {INTERVALS.map((iv) => <option key={iv.value} value={iv.value}>{iv.label}</option>)}
          </select>
        </div>
      </div>

      {error && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px', marginBottom: '20px' }}>{error}</div>}

      {loading ? (
        <div style={{ padding: '80px', textAlign: 'center', color: '#444', fontSize: '13px' }}>Loading revenue data…</div>
      ) : data?.buckets && data?.summary ? (
        <RevenueChartsComponent buckets={data.buckets} summary={data.summary} />
      ) : null}
    </div>
  );
}
