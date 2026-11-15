'use client';

import { useState } from 'react';
import SectionCard from '@/components/shared/SectionCard';
import StackedDetails from '@/components/shared/StackedDetails';
import { Button } from '@/components/ui/button';
import { canAccess, useAdmin } from '@/lib/admin-context';
import { formatRupees } from '@/utils/formatters';
import { computeRefundable, pickDefaultMethod, refundMethodOptions, refundUnavailableReason } from '../lib/refund-form';
import type { PaymentDetail } from '../types/payment.types';
import { RefundPaymentDialog } from './RefundPaymentDialog';

interface RefundPaymentSectionProps {
  payment: PaymentDetail['payment'];
  refunds: PaymentDetail['refunds'];
  /** Reloads the payment and its refunds. */
  onChanged: () => Promise<void>;
}

// The top of the Refunds tab: how much of this payment can still be refunded, and the Refund button.
// What the admin may do depends on their role: "original payment method" needs payments:refund, and
// "wallet" also needs wallet:reconciliation. The backend enforces the same rules.
export function RefundPaymentSection({ payment, refunds, onChanged }: RefundPaymentSectionProps) {
  const { admin } = useAdmin();
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [now] = useState(() => new Date());

  const permissions = admin?.permissions ?? {};
  const canWrite = canAccess(permissions, 'payments', 'refund');
  const canUseWallet = canWrite && canAccess(permissions, 'wallet', 'reconciliation');

  const unavailable = refundUnavailableReason(payment);
  const { refundedPaise, refundablePaise } = computeRefundable(payment.amount_paise, refunds);
  const options = refundMethodOptions({ payment, paymentMethod: payment.payment_method, now, canUseOriginal: canWrite, canUseWallet });
  const hasMethod = pickDefaultMethod(options) !== null;

  return (
    <SectionCard title="Refund this payment">
      {unavailable ? (
        <p className="text-sm text-muted-foreground">{unavailable}</p>
      ) : (
        <>
          <StackedDetails
            items={[
              { label: 'Paid', value: formatRupees(payment.amount_paise) },
              { label: 'Already refunded', value: formatRupees(refundedPaise) },
              { label: 'Can still refund', value: formatRupees(refundablePaise) },
            ]}
          />
          {notice ? (
            <p role="status" className="mt-3 text-sm text-foreground">
              {notice}
            </p>
          ) : null}
          <Button
            type="button"
            className="mt-3"
            disabled={refundablePaise <= 0 || !hasMethod}
            onClick={() => {
              setNotice('');
              setOpen(true);
            }}
          >
            Refund this payment
          </Button>
          {refundablePaise <= 0 ? <p className="mt-2 text-xs text-muted-foreground">This payment is already fully refunded.</p> : null}
          {refundablePaise > 0 && !hasMethod ? <p className="mt-2 text-xs text-muted-foreground">Your role does not allow refunds.</p> : null}
        </>
      )}

      {open ? (
        <RefundPaymentDialog
          paymentId={payment.id}
          customerName={payment.user_name ?? 'Unknown customer'}
          paymentMethod={payment.payment_method}
          refundablePaise={refundablePaise}
          options={options}
          onClose={() => setOpen(false)}
          onChanged={onChanged}
          onIssued={setNotice}
        />
      ) : null}
    </SectionCard>
  );
}
