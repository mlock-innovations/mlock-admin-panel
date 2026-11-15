'use client';

import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatRupees } from '@/utils/formatters';
import { issueRefund } from '../api/payments.api';
import {
  REFUND_REASON_MAX_LENGTH,
  confirmationText,
  paiseToRupeesText,
  parseRupeesToPaise,
  pickDefaultMethod,
  refundErrorHelp,
  refundFormErrors,
  refundSuccessMessage,
  type RefundMethod,
  type RefundMethodOption,
} from '../lib/refund-form';

interface RefundPaymentDialogProps {
  paymentId: string;
  customerName: string;
  paymentMethod: string | null;
  /** What can still be refunded on this payment, in paise. */
  refundablePaise: number;
  options: RefundMethodOption[];
  onClose: () => void;
  /** Called after any attempt that may have changed this payment's refunds, successful or not, so the page reloads them. */
  onChanged: () => Promise<void>;
  /** Called once a refund has been issued, with the message to show on the page. */
  onIssued: (message: string) => void;
}

type Step = 'form' | 'review';

// Refunds part or all of one payment. The backend re-checks everything (permissions, what is left to
// refund, the payment's state), reserves the refund under a lock so two admins cannot over-refund, and
// writes an audit entry. This dialog adds a review step because it moves real money.
export function RefundPaymentDialog({ paymentId, customerName, paymentMethod, refundablePaise, options, onClose, onChanged, onIssued }: RefundPaymentDialogProps) {
  const groupId = useId();
  const [step, setStep] = useState<Step>('form');
  const [method, setMethod] = useState<RefundMethod | null>(() => pickDefaultMethod(options));
  const [amountText, setAmountText] = useState(() => paiseToRupeesText(refundablePaise));
  const [reason, setReason] = useState('');
  const [amountTouched, setAmountTouched] = useState(false);
  const [reasonTouched, setReasonTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const errors = refundFormErrors({ amountText, reason, refundablePaise });
  const amountPaise = parseRupeesToPaise(amountText);
  const chosen = options.find((option) => option.method === method) ?? null;
  const ready = method !== null && chosen !== null && chosen.unavailableReason === null && errors.amount === null && errors.reason === null && amountPaise !== null;
  const showReview = step === 'review' && ready;

  async function confirm() {
    if (!ready || submitting || method === null || amountPaise === null) return;
    setSubmitting(true);
    setError('');

    try {
      await issueRefund(paymentId, method, { amountPaise, reason: reason.trim() });
    } catch (err) {
      setError(refundErrorHelp(err instanceof Error ? err.message : 'The refund could not be issued'));
      setStep('form');
      setSubmitting(false);
      // A refused attempt can still leave a record (a failed or unconfirmed refund), so reload the refunds.
      try {
        await onChanged();
      } catch {
        // The page shows its own refresh problem.
      }
      return;
    }

    // The refund has been issued. Nothing below may report it as failed.
    setSubmitting(false);
    onIssued(refundSuccessMessage({ method, amountPaise }));
    try {
      await onChanged();
    } catch {
      // The page shows its own refresh problem; the refund itself succeeded.
    }
    onClose();
  }

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !submitting) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{showReview ? 'Review refund' : 'Refund this payment'}</DialogTitle>
          <DialogDescription>
            {showReview
              ? 'Check the details. Confirming sends the refund straight away.'
              : 'Sends money back to the customer. You will review the details before anything is refunded. The reason is recorded in the audit log, and a wallet refund also shows it in the customer’s wallet history.'}
          </DialogDescription>
        </DialogHeader>

        {!showReview ? (
          <div className="space-y-4">
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-foreground">Refund to</legend>
              {options.map((option) => {
                const disabled = option.unavailableReason !== null;
                const inputId = `${groupId}-${option.method}`;
                return (
                  <label
                    key={option.method}
                    htmlFor={inputId}
                    className={`flex items-start gap-3 rounded-xl border border-border px-3 py-2.5 ${disabled ? 'opacity-60' : 'cursor-pointer'}`}
                  >
                    <input
                      id={inputId}
                      type="radio"
                      name={groupId}
                      value={option.method}
                      checked={method === option.method}
                      disabled={disabled || submitting}
                      onChange={() => {
                        setMethod(option.method);
                        setError('');
                      }}
                      className="mt-1"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm text-foreground">{option.label}</span>
                      {disabled ? <span className="block text-xs text-muted-foreground">{option.unavailableReason}</span> : null}
                    </span>
                  </label>
                );
              })}
            </fieldset>

            <div className="space-y-1.5">
              <Label htmlFor={`${groupId}-amount`}>Amount (₹)</Label>
              <Input
                id={`${groupId}-amount`}
                value={amountText}
                onChange={(e) => {
                  setAmountText(e.target.value);
                  setAmountTouched(true);
                  setError('');
                }}
                onBlur={() => setAmountTouched(true)}
                inputMode="decimal"
                placeholder="e.g. 50 or 49.50"
                disabled={submitting}
              />
              <p className="text-xs text-muted-foreground">You can still refund {formatRupees(refundablePaise)} on this payment.</p>
              {amountTouched && errors.amount ? <p className="text-xs text-[var(--c-danger-text)]">{errors.amount}</p> : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${groupId}-reason`}>Reason</Label>
              <textarea
                id={`${groupId}-reason`}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  setReasonTouched(true);
                  setError('');
                }}
                onBlur={() => setReasonTouched(true)}
                maxLength={REFUND_REASON_MAX_LENGTH}
                rows={3}
                placeholder="e.g. The locker door would not open"
                disabled={submitting}
                className="w-full resize-y rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              />
              {reasonTouched && errors.reason ? <p className="text-xs text-[var(--c-danger-text)]">{errors.reason}</p> : null}
            </div>

            {error ? (
              <p role="alert" className="text-sm text-[var(--c-danger-text)]">
                {error}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="space-y-3">
            <dl className="divide-y divide-border rounded-xl border border-border text-sm">
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-muted-foreground">Customer</dt>
                <dd className="text-right text-foreground">{customerName}</dd>
              </div>
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-muted-foreground">Refund</dt>
                <dd className="font-semibold tabular-nums text-foreground">{formatRupees(amountPaise ?? 0)}</dd>
              </div>
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-muted-foreground">Refund to</dt>
                <dd className="text-right text-foreground">{chosen?.label}</dd>
              </div>
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-muted-foreground">Reason</dt>
                <dd className="min-w-0 break-words text-right text-foreground">{reason.trim()}</dd>
              </div>
            </dl>
            {method !== null && amountPaise !== null ? <p className="text-sm text-foreground">{confirmationText({ method, amountPaise, paymentMethod })}</p> : null}
          </div>
        )}

        <DialogFooter>
          {!showReview ? (
            <>
              <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setError('');
                  setStep('review');
                }}
                disabled={!ready}
              >
                Review refund
              </Button>
            </>
          ) : (
            <>
              <Button type="button" variant="outline" onClick={() => setStep('form')} disabled={submitting}>
                Back
              </Button>
              <Button type="button" onClick={() => void confirm()} disabled={submitting}>
                {submitting ? 'Refunding…' : 'Confirm refund'}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
