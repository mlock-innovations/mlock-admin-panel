'use client';

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

interface RevenueBucket {
  bucket: string;
  total_bookings: number;
  total_revenue_paise: number;
  completed_bookings: number;
  cancelled_bookings: number;
}

interface RevenueSummary {
  total_revenue_paise: number;
  total_bookings: number;
  from: string;
  to: string;
  interval: string;
}

interface RevenueChartsProps {
  buckets: RevenueBucket[];
  summary: RevenueSummary;
}

function formatRupees(paise: number): string {
  return '₹' + (paise / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short',
  });
}

export default function RevenueCharts({ buckets, summary }: RevenueChartsProps) {
  const chartData = buckets.map((b) => ({
    date: formatDate(b.bucket),
    revenue: b.total_revenue_paise / 100,
    bookings: b.total_bookings,
    cancelled: b.cancelled_bookings,
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '16px' }}>
        {[
          { label: 'Total Revenue', value: formatRupees(summary.total_revenue_paise) },
          { label: 'Total Bookings', value: summary.total_bookings.toString() },
          { label: 'Period', value: `${formatDate(summary.from)} — ${formatDate(summary.to)}` },
          { label: 'Interval', value: summary.interval },
        ].map((card) => (
          <div key={card.label} style={{
            background: '#1a1a1a', border: '1px solid #222',
            borderRadius: '8px', padding: '16px',
          }}>
            <div style={{ fontSize: '12px', color: '#666', marginBottom: '6px' }}>{card.label}</div>
            <div style={{ fontSize: '20px', fontWeight: '700', color: '#ffffff' }}>{card.value}</div>
          </div>
        ))}
      </div>

      {/* Revenue bar chart */}
      <div style={{ background: '#161616', border: '1px solid #222', borderRadius: '12px', padding: '24px' }}>
        <div style={{ fontSize: '14px', fontWeight: '600', color: '#ffffff', marginBottom: '20px' }}>
          Daily Revenue (₹)
        </div>
        {chartData.length === 0 ? (
          <div style={{ color: '#555', fontSize: '13px' }}>No revenue data for this period.</div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={chartData} margin={{ top: 4, right: 8, left: 8, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#222" />
              <XAxis dataKey="date" tick={{ fill: '#666', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#666', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: '8px' }}
                labelStyle={{ color: '#aaa' }}
                itemStyle={{ color: '#0071e3' }}
                formatter={(value) => [`₹${value ?? 0}`, 'Revenue']}
              />
              <Bar dataKey="revenue" fill="#0071e3" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Bookings bar chart */}
      <div style={{ background: '#161616', border: '1px solid #222', borderRadius: '12px', padding: '24px' }}>
        <div style={{ fontSize: '14px', fontWeight: '600', color: '#ffffff', marginBottom: '20px' }}>
          Daily Bookings
        </div>
        {chartData.length === 0 ? (
          <div style={{ color: '#555', fontSize: '13px' }}>No booking data for this period.</div>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData} margin={{ top: 4, right: 8, left: 8, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#222" />
              <XAxis dataKey="date" tick={{ fill: '#666', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#666', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: '8px' }}
                labelStyle={{ color: '#aaa' }}
                formatter={(value, name) => [value ?? 0, name === 'bookings' ? 'Total' : 'Cancelled']}
              />
              <Bar dataKey="bookings" fill="#30d158" radius={[4, 4, 0, 0]} />
              <Bar dataKey="cancelled" fill="#ff6b6b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
