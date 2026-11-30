'use client';

import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import SlideOver from '@/components/overlay/SlideOver';
import EntityLink from '@/components/shared/EntityLink';
import ErrorBanner from '@/components/shared/ErrorBanner';
import IconTile from '@/components/shared/IconTile';
import SectionCard from '@/components/shared/SectionCard';
import StackedDetails, { type StackedItem } from '@/components/shared/StackedDetails';
import ToneTag from '@/components/shared/ToneTag';
import { TONE_COLOR } from '@/components/shared/tone';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { canAccess, useAdmin } from '@/lib/admin-context';
import { bookingDetailHref, paymentDetailHref, userDetailHref } from '@/utils/entity-links';
import { formatDate, formatRelativeTime } from '@/utils/formatters';
import { CheckRefundControl } from '../../refunds/components/CheckRefundControl';
import { RefundToWalletControl } from '../../refunds/components/RefundToWalletControl';
import { refundStatusLabel, refundStatusTone } from '../../refunds/lib/refund-status';
import { userDisplayName, userPhoneLabel } from '../../users/lib/user-display';
import { acknowledgeAlert, resolveAlert } from '../api/alerts.api';
import { useAlertDetail } from '../hooks/useAlertDetail';
import { canAcknowledgeAlert, canResolveAlert, notifiedLabel, resolveNoteError } from '../lib/alert-actions';
import { alertAmountLabel, alertTimeline } from '../lib/alert-detail';
import { alertStatusLabel, alertStatusTone, alertTypeLabel, severityLabel, severityTone } from '../lib/alert-display';
import { alertWhatToDo } from '../lib/alert-replacement';
import { replacedByLabel } from '../../refunds/lib/refund-replacement';

const NONE = '\u2014';

// Links to the Refunds page with this refund open (the same "open" URL parameter the other pages use).
function refundHref(refundId: string): string {
  return `/refunds?open=${encodeURIComponent(refundId)}`;
}

interface AlertDetailSheetProps {
  alertId: string;
  onClose: () => void;
  /** Called after Acknowledge, Resolve or a refund check, so the list and the counts behind the panel refresh. */
  onChanged: () => Promise<void>;
}

// One alert in a wide panel. Left: the facts at a glance. Right: what happened, what to do, the refund, and the timeline.
// Mounted with key={alertId} by the page.
export function AlertDetailSheet({ alertId, onClose, onChanged }: AlertDetailSheetProps) {
  const { admin } = useAdmin();
  const { detail, loading, error, reload } = useAlertDetail(alertId);
  const [resolving, setResolving] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const canWrite = canAccess(admin?.permissions ?? {}, 'payments', 'handle_alerts');
  const alert = detail?.alert ?? null;

  async function refreshAll(): Promise<void> {
    await reload();
    await onChanged();
  }

  async function runAction(action: () => Promise<void>): Promise<void> {
    if (busy) return;
    setBusy(true);
    setActionError('');
    try {
      await action();
      await refreshAll();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'That did not work. Nothing was changed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleAcknowledge(): Promise<void> {
    await runAction(() => acknowledgeAlert(alertId));
  }

  async function handleResolve(): Promise<void> {
    const problem = resolveNoteError(note);
    if (problem) {
      setActionError(problem);
      return;
    }
    await runAction(async () => {
      await resolveAlert(alertId, note.trim());
      setResolving(false);
      setNote('');
    });
  }

  const nextStep = alert ? alertWhatToDo(alert.alert_type, detail?.refund) : null;
  const amountLabel = alert ? alertAmountLabel(alert.amount_paise) : null;
  const showAcknowledge = alert !== null && canWrite && canAcknowledgeAlert(alert.status);
  const showResolve = alert !== null && canWrite && canResolveAlert(alert.status);

  const whereItems: StackedItem[] = [];
  if (alert?.station_name) whereItems.push({ label: 'Station', value: alert.station_name });
  if (alert?.locker_number !== null && alert?.locker_number !== undefined) whereItems.push({ label: 'Locker', value: String(alert.locker_number) });
  if (alert?.invoice_number) whereItems.push({ label: 'Invoice', value: alert.invoice_number });

  const footer =
    alert && (showAcknowledge || showResolve) ? (
      resolving ? (
        <>
          <Button type="button" variant="outline" disabled={busy} onClick={() => { setResolving(false); setActionError(''); }}>
            Cancel
          </Button>
          <Button type="button" disabled={busy} onClick={() => void handleResolve()}>
            {busy ? 'Resolving\u2026' : 'Resolve alert'}
          </Button>
        </>
      ) : (
        <>
          {showAcknowledge ? (
            <Button type="button" variant="outline" disabled={busy} onClick={() => void handleAcknowledge()}>
              {busy ? 'Working\u2026' : 'Acknowledge'}
            </Button>
          ) : null}
          {showResolve ? (
            <Button type="button" disabled={busy} onClick={() => setResolving(true)}>
              Resolve
            </Button>
          ) : null}
        </>
      )
    ) : undefined;

  return (
    <SlideOver
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="wide"
      bare
      leading={<IconTile icon={AlertTriangle} tone={alert ? severityTone(alert.severity) : 'neutral'} size={44} />}
      title={alert ? alert.title : 'Alert'}
      subtitle={alert ? alertTypeLabel(alert.alert_type) : 'What happened and what to do next'}
      headerExtra={
        alert ? (
          <div className="flex">
            <Button type="button" variant="outline" size="sm" className="ml-auto" onClick={() => void reload()} disabled={loading} aria-label="Refresh alert">
              <RefreshCw aria-hidden="true" className={loading ? 'animate-spin' : undefined} />
              Refresh
            </Button>
          </div>
        ) : undefined
      }
      footer={footer}
    >
      {error && !detail ? (
        <div className="p-5">
          <ErrorBanner message={error} />
        </div>
      ) : !detail || !alert ? (
        <div className="space-y-4 p-5" aria-busy={loading}>
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
          <aside className="space-y-4 border-b border-border bg-muted/30 p-5 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
            <section aria-label="Alert summary" className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
              <div className="bg-muted/50 px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs font-medium text-muted-foreground">{amountLabel ? 'Amount involved' : 'Raised'}</div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ToneTag tone={severityTone(alert.severity)}>{severityLabel(alert.severity)}</ToneTag>
                    <ToneTag tone={alertStatusTone(alert.status)}>{alertStatusLabel(alert.status)}</ToneTag>
                  </div>
                </div>
                <div className="mt-1 text-2xl font-semibold tracking-tight text-foreground">{amountLabel ?? formatRelativeTime(alert.created_at)}</div>
                <div className="mt-1.5 text-xs text-muted-foreground">{formatDate(alert.created_at)}</div>
              </div>
            </section>

            {alert.user_name || alert.user_phone || alert.user_id ? (
              <SectionCard
                title="Customer"
                action={
                  alert.user_id ? (
                    <EntityLink href={userDetailHref(alert.user_id)} ariaLabel="Open this customer's profile">
                      View customer
                    </EntityLink>
                  ) : undefined
                }
              >
                <StackedDetails
                  items={[
                    { label: 'Name', value: userDisplayName(alert.user_name) },
                    { label: 'Phone', value: userPhoneLabel(alert.user_phone) },
                    { label: 'Told about this', value: notifiedLabel(alert.user_notified) },
                  ]}
                />
              </SectionCard>
            ) : null}

            {whereItems.length > 0 || alert.booking_id ? (
              <SectionCard
                title="Where"
                action={
                  alert.booking_id ? (
                    <EntityLink href={bookingDetailHref(alert.booking_id)} ariaLabel="Open the booking this alert is about">
                      View booking
                    </EntityLink>
                  ) : undefined
                }
              >
                {whereItems.length > 0 ? <StackedDetails items={whereItems} /> : <p className="text-sm text-muted-foreground">No station or locker is linked.</p>}
              </SectionCard>
            ) : null}

            {alert.refund_id || alert.payment_id ? (
              <SectionCard title="Related records">
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                  {alert.refund_id ? (
                    <EntityLink href={refundHref(alert.refund_id)} ariaLabel="Open the refund this alert is about">
                      View refund
                    </EntityLink>
                  ) : null}
                  {alert.payment_id ? (
                    <EntityLink href={paymentDetailHref(alert.payment_id)} ariaLabel="Open the payment this alert is about">
                      View payment
                    </EntityLink>
                  ) : null}
                </div>
              </SectionCard>
            ) : null}
          </aside>

          <div className="space-y-4 p-5 lg:min-h-0 lg:overflow-y-auto">
            {error ? <ErrorBanner message={error} /> : null}
            {actionError ? <ErrorBanner message={actionError} /> : null}

            <SectionCard title="What happened">
              <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">{alert.description ?? alert.title}</p>
            </SectionCard>

            {nextStep ? (
              <SectionCard title="What to do">
                <p className="text-sm leading-relaxed text-foreground">{nextStep}</p>
              </SectionCard>
            ) : null}

            {detail.refund ? (
              <SectionCard title="Refund">
                <StackedDetails
                  items={[
                    { label: 'Status', value: <ToneTag tone={refundStatusTone(detail.refund.status)}>{refundStatusLabel(detail.refund.status, detail.refund.method)}</ToneTag> },
                    { label: 'Amount', value: alertAmountLabel(detail.refund.amount_paise) ?? NONE },
                    { label: 'Reason', value: detail.refund.reason ?? NONE },
                    ...(detail.refund.method === 'wallet' ? [] : [{ label: 'Razorpay refund ID', value: detail.refund.razorpay_refund_id ?? NONE }]),
                    ...(detail.refund.replaced_by_refund_id ? [{ label: 'Replaced by', value: replacedByLabel(detail.refund.replaced_by_amount_paise) }] : []),
                  ]}
                />
                <CheckRefundControl refundId={detail.refund.id} status={detail.refund.status} method={detail.refund.method} onChecked={refreshAll} />
                <RefundToWalletControl
                  refundId={detail.refund.id}
                  status={detail.refund.status}
                  method={detail.refund.method}
                  amountPaise={Number(detail.refund.amount_paise)}
                  replacedByRefundId={detail.refund.replaced_by_refund_id}
                  onDone={refreshAll}
                />
              </SectionCard>
            ) : null}

            {resolving ? (
              <SectionCard title="Resolve this alert">
                <div className="space-y-2">
                  <Label htmlFor="alert-resolution-note">What was done? This is saved with the alert.</Label>
                  <textarea
                    id="alert-resolution-note"
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    disabled={busy}
                    rows={4}
                    placeholder="e.g. Checked in Razorpay, the refund failed. Refunded the customer to their wallet instead."
                    className="min-h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  />
                </div>
              </SectionCard>
            ) : null}

            {alert.resolution_notes && alert.status === 'resolved' ? (
              <SectionCard title="How it was resolved">
                <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">{alert.resolution_notes}</p>
              </SectionCard>
            ) : null}

            <SectionCard title="Timeline">
              <ol className="space-y-3">
                {alertTimeline(alert).map((event) => (
                  <li key={event.key} className="flex items-start gap-3">
                    <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: TONE_COLOR[event.tone] }} />
                    <div>
                      <p className="text-sm font-medium text-foreground">{event.label}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(event.at)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </SectionCard>
          </div>
        </div>
      )}
    </SlideOver>
  );
}
