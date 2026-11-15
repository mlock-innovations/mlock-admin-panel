'use client';

import EntityLink from '@/components/shared/EntityLink';
import SectionCard from '@/components/shared/SectionCard';
import StackedDetails from '@/components/shared/StackedDetails';
import ToneTag from '@/components/shared/ToneTag';
import { bookingDetailHref, paymentDetailHref, userDetailHref } from '@/utils/entity-links';
import { formatRupees } from '@/utils/formatters';
import { userDisplayName, userPhoneLabel } from '../../users/lib/user-display';
import { refundPaymentNote } from '../lib/refund-display';
import { isStalePending, refundStatusLabel, refundStatusTone } from '../lib/refund-status';
import type { RefundDetail } from '../types/refund-detail.types';

const NONE = '\u2014';

interface RefundSummaryPanelProps {
  detail: RefundDetail;
  now: Date;
}

// The left column of the refund detail: the amount and status, then the customer, booking and payment it belongs to.
export function RefundSummaryPanel({ detail, now }: RefundSummaryPanelProps) {
  const note = refundPaymentNote(detail.amount_paise, detail.payment_amount_paise);

  return (
    <>
      <section aria-label="Refund amount" className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
        <div className="bg-muted/50 px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs font-medium text-muted-foreground">Refund amount</div>
            <div className="flex flex-wrap items-center gap-1.5">
              <ToneTag tone={refundStatusTone(detail.status)}>{refundStatusLabel(detail.status, detail.method)}</ToneTag>
              {isStalePending(detail, now) ? <ToneTag tone="danger">Overdue</ToneTag> : null}
            </div>
          </div>
          <div className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-foreground">{formatRupees(detail.amount_paise)}</div>
          {note ? <div className="mt-1.5 text-xs text-muted-foreground">{note}</div> : null}
        </div>
      </section>

      <SectionCard
        title="Customer"
        action={
          detail.user_id ? (
            <EntityLink href={userDetailHref(detail.user_id)} ariaLabel="Open this customer's profile">
              View customer
            </EntityLink>
          ) : undefined
        }
      >
        <StackedDetails
          items={[
            { label: 'Name', value: userDisplayName(detail.user_name) },
            { label: 'Phone', value: userPhoneLabel(detail.user_phone) },
          ]}
        />
      </SectionCard>

      <SectionCard
        title="Booking"
        action={
          detail.booking_id ? (
            <EntityLink href={bookingDetailHref(detail.booking_id)} ariaLabel="Open this booking">
              View booking
            </EntityLink>
          ) : undefined
        }
      >
        <StackedDetails
          items={[
            { label: 'Invoice', value: detail.invoice_number ?? NONE },
            { label: 'Booking status', value: detail.booking_status ?? NONE },
          ]}
        />
      </SectionCard>

      <SectionCard
        title="Payment"
        action={
          detail.payment_id ? (
            <EntityLink href={paymentDetailHref(detail.payment_id)} ariaLabel="Open the payment this refund belongs to">
              View payment
            </EntityLink>
          ) : undefined
        }
      >
        <StackedDetails items={[{ label: 'Payment amount', value: detail.payment_amount_paise === null ? NONE : formatRupees(detail.payment_amount_paise) }]} />
      </SectionCard>
    </>
  );
}
