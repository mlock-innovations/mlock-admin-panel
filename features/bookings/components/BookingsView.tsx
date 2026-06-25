// ─── BookingsView ─────────────────────────────────────────────────────────────
// Top-level component for the bookings feature.
// Assembles BookingFilters, BookingsTable, Pagination, and BookingDetailPanel.
// The page file imports only this component — nothing else.

'use client';

import { useState } from 'react';
import { useBookings } from '../hooks/useBookings';
import { BookingFilters } from './BookingFilters';
import { BookingsTable } from './BookingsTable';
import { BookingDetailPanel } from './BookingDetailPanel';
import { Card, CardContent } from '@/components/ui/card';
import PageHeader from '@/components/layout/PageHeader';
import { COLORS } from '@/utils/constants';
import type { BookingFilters as BookingFiltersType } from '../types/booking.types';

export function BookingsView() {
  const { bookings, total, loading, error, filters, pagination, refresh } =
    useBookings();

  const [selectedId, setSelectedId] = useState<string | null>(null);

  function handleRowClick(booking: { id: string }) {
    setSelectedId((prev) => (prev === booking.id ? null : booking.id));
  }

  return (
    <div style={{ padding: '32px', maxWidth: '1300px' }}>
      <PageHeader
        title="Bookings"
        description={
          total > 0
            ? `${total} booking${total !== 1 ? 's' : ''} total`
            : 'All bookings across all stations'
        }
      />

      {/* Filters */}
      <BookingFilters
        pending={filters.pending}
        hasActive={filters.hasActive}
        onChange={(key: keyof BookingFiltersType, value: string) =>
          filters.setPending(key, value)
        }
        onApply={filters.apply}
        onClear={filters.clear}
      />

      {/* Error */}
      {error && (
        <div style={{
          background: COLORS.dangerBg,
          border: `1px solid ${COLORS.dangerBorder}`,
          color: COLORS.dangerText,
          borderRadius: '8px',
          padding: '12px 16px',
          fontSize: '13px',
          marginBottom: '16px',
        }}>
          {error}
        </div>
      )}

      {/* Table */}
      <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
        <CardContent style={{ padding: '0' }}>
          {loading ? (
            <div style={{
              padding: '48px',
              textAlign: 'center',
              color: COLORS.textFaint,
              fontSize: '13px',
            }}>
              Loading bookings…
            </div>
          ) : (
            <BookingsTable
              bookings={bookings}
              selectedId={selectedId}
              onRowClick={handleRowClick}
            />
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {total > pagination.pageSize && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: '16px',
          padding: '0 4px',
        }}>
          <div style={{ fontSize: '12px', color: COLORS.textFaint }}>
            {pagination.from}–{pagination.to} of {total} bookings
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={pagination.goPrev}
              disabled={!pagination.canPrev}
              style={{
                background: COLORS.card,
                border: `1px solid ${COLORS.borderLight}`,
                borderRadius: '6px',
                color: pagination.canPrev ? '#aaa' : COLORS.border,
                fontSize: '13px',
                padding: '6px 14px',
                cursor: pagination.canPrev ? 'pointer' : 'not-allowed',
              }}
            >
              ← Prev
            </button>
            <span style={{
              fontSize: '12px',
              color: COLORS.textFaint,
              padding: '6px 4px',
              lineHeight: '1.8',
            }}>
              {pagination.page + 1} / {pagination.totalPages}
            </span>
            <button
              onClick={pagination.goNext}
              disabled={!pagination.canNext}
              style={{
                background: COLORS.card,
                border: `1px solid ${COLORS.borderLight}`,
                borderRadius: '6px',
                color: pagination.canNext ? '#aaa' : COLORS.border,
                fontSize: '13px',
                padding: '6px 14px',
                cursor: pagination.canNext ? 'pointer' : 'not-allowed',
              }}
            >
              Next →
            </button>
          </div>
        </div>
      )}

      {/* Detail panel */}
      {selectedId && (
        <BookingDetailPanel
          bookingId={selectedId}
          onClose={() => setSelectedId(null)}
          onActionSuccess={() => {
            setSelectedId(null);
            refresh();
          }}
        />
      )}
    </div>
  );
}
