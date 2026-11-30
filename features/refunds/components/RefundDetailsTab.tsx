'use client';

import CopyableValue from '@/components/shared/CopyableValue';
import SectionCard from '@/components/shared/SectionCard';
import StackedDetails, { type StackedItem } from '@/components/shared/StackedDetails';
import { TONE_SOFT_BG, type Tone } from '@/components/shared/tone';
import { formatDate } from '@/utils/formatters';
import { initiatedByLabel } from '../lib/refund-display';
import { replacedNote } from '../lib/refund-replacement';
import { isStalePending, STALE_PENDING_HOURS } from '../lib/refund-status';
import type { RefundDetail } from '../types/refund-detail.types';

const NONE = '\u2014';

function Note({ tone, children }: { tone: Tone; children: string }) {
  return (
    <p role="note" className="rounded-xl border border-border px-4 py-3 text-sm text-foreground" style={{ background: TONE_SOFT_BG[tone] }}>
      {children}
    </p>
  );
}

function idValue(value: string | null, label: string) {
  return value ? <CopyableValue value={value} label={label} /> : NONE;
}

interface RefundDetailsTabProps {
  detail: RefundDetail;
  now: Date;
}

// The facts of one refund, plus a plain-words note when it failed or has waited too long.
export function RefundDetailsTab({ detail, now }: RefundDetailsTabProps) {
  const refundItems: StackedItem[] = [
    { label: 'Reason', value: detail.reason ?? NONE },
    ...(detail.method === 'wallet' ? [{ label: 'Paid to', value: 'Customer\u2019s wallet' }] : []),
    ...(detail.replaces_refund_id ? [{ label: 'Replaces refund', value: idValue(detail.replaces_refund_id, 'Replaced refund ID') }] : []),
    ...(detail.replaced_by_refund_id ? [{ label: 'Replaced by', value: idValue(detail.replaced_by_refund_id, 'Wallet refund ID') }] : []),
    { label: 'Requested by', value: initiatedByLabel(detail.initiated_by) },
    { label: 'Requested on', value: formatDate(detail.created_at) },
    ...(detail.processed_at ? [{ label: 'Confirmed on', value: formatDate(detail.processed_at) }] : []),
    { label: 'Last updated', value: formatDate(detail.updated_at) },
  ];

  return (
    <div className="space-y-4">
      {detail.status === 'failed' && detail.replaced_by_refund_id ? <Note tone="success">{replacedNote(detail.replaced_by_amount_paise)}</Note> : null}
      {detail.status === 'failed' && !detail.replaced_by_refund_id ? (
        <Note tone="danger">
          Razorpay reported that this refund failed, so the customer has not received this money. You can refund them to their wallet instead, or look up the refund in the Razorpay dashboard using the IDs below.
        </Note>
      ) : null}
      {detail.initiated_by === 'razorpay' ? (
        <Note tone="info">This refund was made directly in the Razorpay dashboard, not from this panel. It was recorded here from the Razorpay notification.</Note>
      ) : null}
      {isStalePending(detail, now) ? (
        <Note tone="warning">
          {`More than ${STALE_PENDING_HOURS} hours have passed without a confirmation from Razorpay. Look up the refund in the Razorpay dashboard using the IDs below.`}
        </Note>
      ) : null}

      <SectionCard title="Refund">
        <StackedDetails items={refundItems} />
      </SectionCard>

      {detail.method === 'wallet' ? null : (
        <SectionCard title="Razorpay">
          <StackedDetails
            items={[
              { label: 'Refund ID', value: idValue(detail.razorpay_refund_id, 'Razorpay refund ID') },
              { label: 'Payment ID', value: idValue(detail.razorpay_payment_id, 'Razorpay payment ID') },
              { label: 'Order ID', value: idValue(detail.razorpay_order_id, 'Razorpay order ID') },
            ]}
          />
        </SectionCard>
      )}
    </div>
  );
}
