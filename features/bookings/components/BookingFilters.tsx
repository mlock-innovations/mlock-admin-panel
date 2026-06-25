// ─── BookingFilters ───────────────────────────────────────────────────────────
// The filter bar for the bookings list.
// Receives pending filter state and callbacks — knows nothing about fetching.

'use client';

import { COLORS, BOOKING_STATUSES } from '@/utils/constants';
import type { BookingFilters } from '../types/booking.types';

interface BookingFiltersProps {
  pending: BookingFilters;
  hasActive: boolean;
  onChange: (key: keyof BookingFilters, value: string) => void;
  onApply: () => void;
  onClear: () => void;
}

const labelStyle: React.CSSProperties = {
  fontSize: '11px',
  color: COLORS.textFaint,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  marginBottom: '4px',
};

const inputStyle: React.CSSProperties = {
  background: COLORS.card,
  border: `1px solid ${COLORS.borderLight}`,
  borderRadius: '6px',
  color: COLORS.text,
  fontSize: '13px',
  padding: '7px 10px',
  outline: 'none',
};

export function BookingFilters({
  pending,
  hasActive,
  onChange,
  onApply,
  onClear,
}: BookingFiltersProps) {
  return (
    <div style={{
      display: 'flex',
      gap: '10px',
      alignItems: 'flex-end',
      flexWrap: 'wrap',
      marginBottom: '20px',
    }}>

      {/* Status */}
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <label style={labelStyle}>Status</label>
        <select
          value={pending.status}
          onChange={(e) => onChange('status', e.target.value)}
          style={{ ...inputStyle, cursor: 'pointer', colorScheme: 'dark' }}
        >
          <option value="">All statuses</option>
          {BOOKING_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {/* From date */}
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <label style={labelStyle}>From</label>
        <input
          type="date"
          value={pending.fromDate}
          onChange={(e) => onChange('fromDate', e.target.value)}
          style={{ ...inputStyle, colorScheme: 'dark' }}
        />
      </div>

      {/* To date */}
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <label style={labelStyle}>To</label>
        <input
          type="date"
          value={pending.toDate}
          onChange={(e) => onChange('toDate', e.target.value)}
          style={{ ...inputStyle, colorScheme: 'dark' }}
        />
      </div>

      {/* Search */}
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: '200px' }}>
        <label style={labelStyle}>Search</label>
        <input
          type="text"
          placeholder="Invoice number (MLK-…) or user name"
          value={pending.search}
          onChange={(e) => onChange('search', e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') onApply(); }}
          style={inputStyle}
        />
      </div>

      {/* Apply */}
      <button
        onClick={onApply}
        style={{
          background: COLORS.accent,
          border: 'none',
          borderRadius: '6px',
          color: COLORS.text,
          fontSize: '13px',
          padding: '8px 16px',
          cursor: 'pointer',
          fontWeight: '500',
          whiteSpace: 'nowrap',
        }}
      >
        Apply
      </button>

      {/* Clear — only shown when filters are active */}
      {hasActive && (
        <button
          onClick={onClear}
          style={{
            background: 'none',
            border: `1px solid ${COLORS.border}`,
            borderRadius: '6px',
            color: COLORS.textMuted,
            fontSize: '13px',
            padding: '8px 12px',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          Clear
        </button>
      )}
    </div>
  );
}
