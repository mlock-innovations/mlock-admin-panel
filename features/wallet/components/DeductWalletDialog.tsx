'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatRupees } from '@/utils/formatters';
import { deductFromWallet } from '../api/wallet.api';
import { REASON_MAX, checkDeduction, deductionSuccessMessage } from '../lib/wallet-deduction';

interface DeductWalletDialogProps {
  userId: string;
  userName: string;
  userPhone: string;
  balancePaise: number;
  isLocked: boolean;
  onClose: () => void;
  /**
   * Called once the money has been deducted, with the message to show on the page.
   * It should refresh the page's data and report its own problems; it is not part of the deduction.
   */
  onDeducted: (message: string) => Promise<void>;
}

type Step = 'form' | 'review';

// Deducts money from a customer's wallet (a penalty or a correction). The backend never lets a wallet
// go below zero, refuses a locked wallet, requires a reason and writes an audit entry.
// This dialog adds a review step because it moves real money.
export function DeductWalletDialog({ userId, userName, userPhone, balancePaise, isLocked, onClose, onDeducted }: DeductWalletDialogProps) {
  const [step, setStep] = useState<Step>('form');
  const [amountText, setAmountText] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const check = checkDeduction({ amountText, reasonText: reason, balancePaise, isLocked });
  const amountError = check.ok ? null : check.amountError;
  const reasonError = check.ok ? null : check.reasonError;

  async function confirm() {
    if (!check.ok || submitting) return;
    setSubmitting(true);
    setError('');

    let message: string;
    try {
      const result = await deductFromWallet(userId, { amountPaise: check.amountPaise, reason: check.reason });
      message = deductionSuccessMessage(result.debitedPaise, result.newBalancePaise);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deduction failed');
      setStep('form');
      setSubmitting(false);
      return;
    }

    // The money has moved. Nothing below may report the deduction as failed.
    setSubmitting(false);
    try {
      await onDeducted(message);
    } catch {
      // The page shows its own refresh problem; the deduction itself succeeded.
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
          <DialogTitle>{step === 'form' ? 'Deduct from wallet' : 'Review deduction'}</DialogTitle>
          <DialogDescription>
            {step === 'form'
              ? 'Removes money from this customer’s wallet, for example a penalty or a correction. The balance can never go below ₹0. The reason is shown in the customer’s transaction history and recorded in the audit log.'
              : 'Check the details. Confirming moves the money straight away.'}
          </DialogDescription>
        </DialogHeader>

        {isLocked ? (
          <p role="alert" className="text-sm text-[var(--c-danger-text)]">
            This wallet is locked, so money cannot be deducted until it is unlocked.
          </p>
        ) : null}

        {step === 'form' || !check.ok ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="deduct-amount">Amount (₹)</Label>
              <Input
                id="deduct-amount"
                value={amountText}
                onChange={(e) => setAmountText(e.target.value)}
                inputMode="decimal"
                placeholder="e.g. 50 or 49.50"
                disabled={isLocked}
              />
              {amountError ? <p className="text-xs text-[var(--c-danger-text)]">{amountError}</p> : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="deduct-reason">Reason</Label>
              <textarea
                id="deduct-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={REASON_MAX}
                rows={3}
                placeholder="e.g. Penalty for a damaged locker"
                disabled={isLocked}
                className="w-full resize-y rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              />
              {reasonError ? <p className="text-xs text-[var(--c-danger-text)]">{reasonError}</p> : null}
            </div>

            {error ? (
              <p role="alert" className="text-sm text-[var(--c-danger-text)]">
                {error}
              </p>
            ) : null}
          </div>
        ) : (
          <dl className="divide-y divide-border rounded-xl border border-border text-sm">
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-muted-foreground">Customer</dt>
              <dd className="text-right text-foreground">
                {userName || 'Unknown'} ({userPhone})
              </dd>
            </div>
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-muted-foreground">Deduct</dt>
              <dd className="font-semibold tabular-nums text-[var(--c-danger-text)]">{formatRupees(check.amountPaise)}</dd>
            </div>
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-muted-foreground">Balance</dt>
              <dd className="tabular-nums text-foreground">
                {formatRupees(balancePaise)} → <span className="font-semibold">{formatRupees(check.balanceAfterPaise)}</span>
              </dd>
            </div>
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-muted-foreground">Reason</dt>
              <dd className="min-w-0 break-words text-right text-foreground">{check.reason}</dd>
            </div>
          </dl>
        )}

        <DialogFooter>
          {step === 'form' || !check.ok ? (
            <>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setError('');
                  setStep('review');
                }}
                disabled={!check.ok}
              >
                Review deduction
              </Button>
            </>
          ) : (
            <>
              <Button type="button" variant="outline" onClick={() => setStep('form')} disabled={submitting}>
                Back
              </Button>
              <Button type="button" variant="destructive" onClick={() => void confirm()} disabled={submitting}>
                {submitting ? 'Deducting…' : 'Confirm deduction'}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
