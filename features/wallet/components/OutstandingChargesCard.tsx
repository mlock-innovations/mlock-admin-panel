'use client';

import { useState } from 'react';
import TableCard from '@/components/data-table/TableCard';
import ErrorBanner from '@/components/shared/ErrorBanner';
import ToneTag from '@/components/shared/ToneTag';
import { Button } from '@/components/ui/button';
import { useCan } from '@/lib/use-can';
import { Skeleton } from '@/components/ui/skeleton';
import { waiveBookingDue } from '../api/wallet.api';
import { DUE_STATUS_LABEL, DUE_STATUS_TONE, checkWaiveReason, describeDue, duesSummary, waiveButtonLabel } from '../lib/booking-dues';
import { REASON_MAX } from '../lib/wallet-deduction';
import type { BookingDueRow, UserDuesData } from '../types/wallet.types';

interface OutstandingChargesCardProps {
  data: UserDuesData | null;
  loading: boolean;
  error: string;
  /** Loads the charges again, for example after one is waived. */
  onReload: () => Promise<void>;
}

function DueSummary({ due }: { due: BookingDueRow }) {
  const description = describeDue(due);
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm font-medium text-foreground">{description.title}</div>
        <ToneTag tone={DUE_STATUS_TONE[due.status]}>{DUE_STATUS_LABEL[due.status]}</ToneTag>
      </div>
      <div className="mt-1 text-sm tabular-nums text-foreground">{description.amountLine}</div>
      <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
        {description.lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </>
  );
}

// A customer's charges the wallet could not cover. Support can waive a pending one with a reason;
// the backend records the reason on the booking timeline and in the audit log.
export function OutstandingChargesCard({ data, loading, error, onReload }: OutstandingChargesCardProps) {
  const canWaive = useCan('wallet.adjust');
  const [waivingId, setWaivingId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [waiveError, setWaiveError] = useState('');

  const check = checkWaiveReason(reason);
  const reasonMessage = !check.ok ? check.error : null;
  const summary = data === null ? null : duesSummary(data);

  function startWaive(dueId: string) {
    setWaivingId(dueId);
    setReason('');
    setWaiveError('');
  }

  function cancelWaive() {
    setWaivingId(null);
    setReason('');
    setWaiveError('');
  }

  async function confirmWaive(dueId: string) {
    if (!check.ok || submitting) return;
    setSubmitting(true);
    setWaiveError('');
    try {
      await waiveBookingDue(dueId, check.reason);
      setWaivingId(null);
      setReason('');
      await onReload();
    } catch (err) {
      setWaiveError(err instanceof Error ? err.message : 'Could not waive the charge');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <TableCard className="mb-6">
      <div className="border-b border-border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">Outstanding charges</h2>
          {summary ? <ToneTag tone={summary.tone}>{summary.text}</ToneTag> : null}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Charges the wallet could not cover. While one is pending the customer cannot book a new locker. Waiving cancels the charge.
        </p>
      </div>

      {loading ? (
        <div className="space-y-3 p-4">
          {[0, 1].map((row) => (
            <Skeleton key={row} className="h-16 w-full" />
          ))}
        </div>
      ) : error !== '' ? (
        <div className="p-4">
          <ErrorBanner message={error} />
        </div>
      ) : data === null || data.dues.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">This customer has no outstanding charges, now or in the past.</p>
      ) : (
        <ul className="divide-y divide-border">
          {data.dues.map((due) => {
            const isOpen = canWaive && due.status === 'pending' && waivingId === due.id;
            const reasonId = `waive-reason-${due.id}`;
            return (
              <li key={due.id} className="p-4">
                <DueSummary due={due} />

                {canWaive && due.status === 'pending' && !isOpen ? (
                  <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => startWaive(due.id)}>
                    Waive this charge
                  </Button>
                ) : null}

                {isOpen ? (
                  <div className="mt-3 space-y-2">
                    <label htmlFor={reasonId} className="block text-xs font-medium text-foreground">
                      Reason for waiving
                    </label>
                    <textarea
                      id={reasonId}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      maxLength={REASON_MAX}
                      rows={2}
                      placeholder="e.g. Door sensor fault confirmed by support"
                      className="w-full resize-y rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    <div aria-live="polite">
                      {reasonMessage ? <p className="text-xs text-[var(--c-danger-text)]">{reasonMessage}</p> : null}
                      {waiveError ? <p className="text-xs text-[var(--c-danger-text)]">{waiveError}</p> : null}
                    </div>
                    <div className="flex gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={cancelWaive} disabled={submitting}>
                        Cancel
                      </Button>
                      <Button type="button" size="sm" onClick={() => void confirmWaive(due.id)} disabled={submitting || !check.ok}>
                        {submitting ? 'Waiving…' : waiveButtonLabel(due)}
                      </Button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </TableCard>
  );
}
