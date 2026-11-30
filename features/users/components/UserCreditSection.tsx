'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import ErrorBanner from '@/components/shared/ErrorBanner';
import SectionCard from '@/components/shared/SectionCard';
import { TONE_TEXT } from '@/components/shared/tone';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { creditWallet } from '@/features/wallet/api/wallet.api';
import { formatRupees } from '@/utils/formatters';
import { checkCreditInput, creditSuccessMessage } from '../lib/user-detail';

interface UserCreditSectionProps {
  userId: string;
  /** Called after a credit succeeds, so the page can refresh the balance. */
  onCredited: () => void;
}

// Adds money to the customer's wallet. The reason is saved to the audit trail.
export function UserCreditSection({ userId, onCredited }: UserCreditSectionProps) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const inFlight = useRef(false);
  const amountId = useId();
  const reasonId = useId();

  const check = checkCreditInput(amount, reason);

  function handleOpenChange(next: boolean) {
    if (loading) return;
    if (next) setSuccess('');
    if (!next) {
      setAmount('');
      setReason('');
      setError('');
    }
    setOpen(next);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // A second submit while one is running must never credit twice.
    if (inFlight.current) return;
    const result = checkCreditInput(amount, reason);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    inFlight.current = true;
    setLoading(true);
    setError('');
    try {
      const credited = await creditWallet(userId, { amountPaise: result.amountPaise, reason: result.reason });
      setSuccess(creditSuccessMessage(result.amountPaise, credited.newBalancePaise));
      setOpen(false);
      setAmount('');
      setReason('');
      onCredited();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to credit the wallet.');
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }

  return (
    <SectionCard title="Add wallet credit">
      <p className="text-sm text-muted-foreground">Adds money to this customer&apos;s MLock wallet. The action and your reason are saved to the audit trail.</p>
      {success ? (
        <p role="status" className="mt-3 text-sm font-medium" style={{ color: TONE_TEXT.success }}>
          {success}
        </p>
      ) : null}
      <div className="mt-3">
        <Button type="button" size="sm" onClick={() => handleOpenChange(true)}>
          Add credit
        </Button>
      </div>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Add wallet credit</DialogTitle>
              <DialogDescription>Check the amount carefully. Credits cannot be undone from here.</DialogDescription>
            </DialogHeader>

            {error ? <ErrorBanner message={error} /> : null}

            <div className="grid gap-1.5">
              <label htmlFor={amountId} className="text-sm font-medium text-foreground">
                Amount (rupees)
              </label>
              <Input id={amountId} value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="e.g. 50 or 50.25" autoComplete="off" disabled={loading} />
            </div>

            <div className="grid gap-1.5">
              <label htmlFor={reasonId} className="text-sm font-medium text-foreground">
                Reason
              </label>
              <Input id={reasonId} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Compensation for a locker fault on 18 Jun" autoComplete="off" disabled={loading} />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" disabled={loading} onClick={() => handleOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!check.ok || loading}>
                {loading ? 'Crediting\u2026' : check.ok ? `Credit ${formatRupees(check.amountPaise)}` : 'Credit wallet'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </SectionCard>
  );
}
