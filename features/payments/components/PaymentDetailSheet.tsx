'use client';

import { IndianRupee, RefreshCw } from 'lucide-react';
import SlideOver from '@/components/overlay/SlideOver';
import CopyableValue from '@/components/shared/CopyableValue';
import EmptyState from '@/components/shared/EmptyState';
import EntityLink from '@/components/shared/EntityLink';
import ErrorBanner from '@/components/shared/ErrorBanner';
import IconTile from '@/components/shared/IconTile';
import { LifecycleTracePanel } from '@/components/shared/LifecycleTracePanel';
import SectionCard from '@/components/shared/SectionCard';
import StackedDetails, { type StackedItem } from '@/components/shared/StackedDetails';
import ToneTag from '@/components/shared/ToneTag';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useUrlTab } from '@/hooks/useUrlTab';
import { bookingDetailHref, userDetailHref } from '@/utils/entity-links';
import { formatDate, formatRupees, formatShortId } from '@/utils/formatters';
import { readChoice } from '@/utils/url-state';
import { usePaymentDetail } from '../hooks/usePaymentDetail';
import { refundMethodLabel } from '../lib/refund-form';
import { CheckRefundControl } from '../../refunds/components/CheckRefundControl';
import { initiatedByLabel } from '../../refunds/lib/refund-display';
import { refundStatusLabel } from '../../refunds/lib/refund-status';
import { RefundPaymentSection } from './RefundPaymentSection';
import { SyncRefundsControl } from './SyncRefundsControl';
import {
  describeCustomer,
  isReceiptAvailable,
  paymentMethodLabel,
  paymentStatusLabel,
  paymentStatusTone,
  paymentTypeLabel,
  refundStatusTone,
} from '../lib/payment-display';
import type { PaymentDetail } from '../types/payment.types';

interface PaymentDetailSheetProps {
  paymentId: string;
  onClose: () => void;
}

type DetailPayment = PaymentDetail['payment'];

const TAB_TRIGGER_CLASS = 'flex-none px-3';

// The tabs of the detail. The selected one is kept in the URL (?tab=...), so a refresh reopens it.
const DETAIL_TABS = ['activity', 'refunds'] as const;

function paymentFacts(payment: DetailPayment): StackedItem[] {
  return [
    { label: 'Method', value: paymentMethodLabel(payment.payment_method) },
    { label: 'Created', value: formatDate(payment.created_at) },
    { label: 'Captured', value: payment.captured_at ? formatDate(payment.captured_at) : '—' },
    { label: 'Payment record', value: <CopyableValue value={payment.id} label="payment ID" /> },
  ];
}

function gatewayFacts(payment: DetailPayment): StackedItem[] {
  const items: StackedItem[] = [];
  if (payment.razorpay_payment_id) {
    items.push({ label: 'Razorpay payment', value: <CopyableValue value={payment.razorpay_payment_id} label="Razorpay payment ID" /> });
  }
  if (payment.razorpay_order_id) {
    items.push({ label: 'Razorpay order', value: <CopyableValue value={payment.razorpay_order_id} label="Razorpay order ID" /> });
  }
  return items;
}

// The payment detail: a wide slide-over with the payment at a glance on the left and tabs on the right.
// The tab bar stays in place; only the content under it scrolls.
export function PaymentDetailSheet({ paymentId, onClose }: PaymentDetailSheetProps) {
  const { detail, loading, error, reload } = usePaymentDetail(paymentId);
  const [tab, setTab] = useUrlTab(DETAIL_TABS, 'activity');

  const payment = detail?.payment ?? null;
  const refunds = detail?.refunds ?? [];
  const trace = detail?.lifecycleTrace ?? [];
  const customer = payment ? describeCustomer(payment.user_name, payment.user_phone, Boolean(payment.user_id)) : null;
  const gateway = payment ? gatewayFacts(payment) : [];

  return (
    <SlideOver
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="wide"
      bare
      leading={payment ? <IconTile icon={IndianRupee} tone={paymentStatusTone(payment.status)} size={44} /> : undefined}
      title={payment ? formatRupees(payment.amount_paise) : 'Payment'}
      subtitle={payment ? `${paymentTypeLabel(payment.payment_type)} \u00b7 ${payment.invoice_number ?? formatShortId(payment.id)}` : undefined}
      headerExtra={
        payment ? (
          <div className="flex flex-wrap items-center gap-2">
            <ToneTag tone={paymentStatusTone(payment.status)}>{paymentStatusLabel(payment.status)}</ToneTag>
            <Button type="button" variant="outline" size="sm" className="ml-auto" onClick={() => void reload()} disabled={loading} aria-label="Refresh payment details">
              <RefreshCw aria-hidden="true" className={loading ? 'animate-spin' : undefined} />
              Refresh
            </Button>
          </div>
        ) : undefined
      }
    >
      {error ? (
        <div className="p-5">
          <ErrorBanner message={error} />
        </div>
      ) : !payment || !customer ? (
        <div className="space-y-4 p-5" aria-busy={loading}>
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
          <aside className="space-y-4 border-b border-border bg-muted/30 p-5 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
            <SectionCard title="Customer">
              <div className="min-w-0">
                <div className="font-medium text-foreground">
                  {payment.user_id ? (
                    <EntityLink href={userDetailHref(payment.user_id)} ariaLabel={`Open ${customer.primary} in Users`}>
                      {customer.primary}
                    </EntityLink>
                  ) : (
                    customer.primary
                  )}
                </div>
                {customer.secondary ? <div className="mt-0.5 text-xs text-muted-foreground">{customer.secondary}</div> : null}
              </div>
            </SectionCard>

            {payment.booking_id ? (
              <SectionCard title="Booking">
                <StackedDetails
                  items={[
                    {
                      label: 'Booking',
                      value: (
                        <EntityLink href={bookingDetailHref(payment.booking_id)} ariaLabel="Open this booking in Bookings">
                          {payment.invoice_number ?? formatShortId(payment.booking_id)}
                        </EntityLink>
                      ),
                    },
                    { label: 'Booking status', value: <span className="capitalize">{payment.booking_status ?? '—'}</span> },
                  ]}
                />
              </SectionCard>
            ) : null}

            <SectionCard title="Payment">
              <StackedDetails items={paymentFacts(payment)} />
            </SectionCard>

            {gateway.length > 0 ? (
              <SectionCard title="Razorpay">
                <StackedDetails items={gateway} />
              </SectionCard>
            ) : null}

            {payment.failure_reason ? (
              <SectionCard title="Why it failed">
                <p className="text-sm break-words text-destructive">{payment.failure_reason}</p>
              </SectionCard>
            ) : null}

            {payment.receipt_url && isReceiptAvailable(payment.status) ? (
              <SectionCard title="Receipt">
                <a
                  href={`/api/admin/payments/${payment.id}/receipt`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  Open the receipt (PDF)
                </a>
              </SectionCard>
            ) : null}
          </aside>

          <div className="flex min-h-0 flex-col lg:overflow-hidden">
            <Tabs
              value={tab}
              onValueChange={(value) => setTab(readChoice(value, DETAIL_TABS, 'activity'))}
              className="flex min-h-0 flex-1 flex-col gap-0"
            >
              <div className="sticky top-0 z-10 bg-popover px-5 pt-5 lg:static">
                <TabsList variant="line" className="w-full justify-start border-b border-border">
                  <TabsTrigger value="activity" className={TAB_TRIGGER_CLASS}>
                    Activity log ({trace.length})
                  </TabsTrigger>
                  <TabsTrigger value="refunds" className={TAB_TRIGGER_CLASS}>
                    Refunds ({refunds.length})
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="px-5 pb-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                <TabsContent value="activity" className="pt-4">
                  {trace.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No activity has been recorded for this payment yet.</p>
                  ) : (
                    <LifecycleTracePanel entries={trace} />
                  )}
                </TabsContent>

                <TabsContent value="refunds" className="space-y-3 pt-4">
                  <RefundPaymentSection payment={payment} refunds={refunds} onChanged={reload} />
                  <SyncRefundsControl paymentId={payment.id} razorpayPaymentId={payment.razorpay_payment_id} onSynced={reload} />
                  {refunds.length === 0 ? (
                    <EmptyState title="No refunds" description="This payment has not been refunded." />
                  ) : (
                    refunds.map((refund) => (
                      <div key={refund.id} className="rounded-xl border border-border bg-card p-4">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-base font-semibold text-foreground">{formatRupees(refund.amount_paise)}</span>
                          <ToneTag tone={refundStatusTone(refund.status)}>{refundStatusLabel(refund.status, refund.method)}</ToneTag>
                        </div>
                        <p className="mt-2 text-sm break-words text-foreground">{refund.reason}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Started {formatDate(refund.created_at)} by {initiatedByLabel(refund.initiated_by)}{` \u00b7 ${refundMethodLabel(refund.method)}`}
                          {refund.processed_at ? ` \u00b7 processed ${formatDate(refund.processed_at)}` : ''}
                        </p>
                        {refund.razorpay_refund_id ? (
                          <div className="mt-2">
                            <CopyableValue value={refund.razorpay_refund_id} label="Razorpay refund ID" />
                          </div>
                        ) : null}
                        <CheckRefundControl refundId={refund.id} status={refund.status} method={refund.method} onChecked={reload} />
                      </div>
                    ))
                  )}
                </TabsContent>
              </div>
            </Tabs>
          </div>
        </div>
      )}
    </SlideOver>
  );
}
