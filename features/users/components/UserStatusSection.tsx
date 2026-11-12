'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { COLORS } from '@/utils/constants';

interface UserStatusSectionProps {
  isActive: boolean;
  /** The customer's name, shown in the dialog title. */
  userLabel: string;
  loading: boolean;
  error: string;
  clearError: () => void;
  onSuspend: (reason: string) => Promise<boolean>;
  onReactivate: () => Promise<boolean>;
}

// Suspend an active customer (a reason is required) or reactivate a suspended one.
// The error is shown only inside this section's own dialog, because the same error state is shared with other actions.
export function UserStatusSection({ isActive, userLabel, loading, error, clearError, onSuspend, onReactivate }: UserStatusSectionProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const inFlight = useRef(false);
  const reasonId = useId();
  const ready = !isActive || reason.trim() !== '';

  function handleOpenChange(next: boolean) {
    if (loading) return;
    clearError();
    if (!next) setReason('');
    setOpen(next);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || inFlight.current) return;
    inFlight.current = true;
    try {
      const success = isActive ? await onSuspend(reason.trim()) : await onReactivate();
      if (success) {
        setOpen(false);
        setReason('');
      }
    } finally {
      inFlight.current = false;
    }
  }

  const heading = isActive ? 'Suspend user' : 'Reactivate user';

  return (
    <section aria-label={heading} className="rounded-2xl border bg-card p-4 shadow-xs" style={isActive ? { borderColor: COLORS.dangerBorder } : undefined}>
      <h3 className="text-sm font-semibold" style={isActive ? { color: COLORS.dangerText } : undefined}>
        {heading}
      </h3>
      <p className="mt-2 text-sm text-muted-foreground">
        {isActive
          ? 'Suspend this account if the customer must not use MLock. The reason you enter is saved with the suspension.'
          : 'This account is suspended. Reactivating it marks the account as active again.'}
      </p>
      <div className="mt-3">
        <Button type="button" variant={isActive ? 'destructive' : 'default'} size="sm" onClick={() => handleOpenChange(true)}>
          {heading}
        </Button>
      </div>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>
                {isActive ? 'Suspend' : 'Reactivate'} {userLabel}?
              </DialogTitle>
              <DialogDescription>
                {isActive ? 'Enter the reason so it is saved with the suspension.' : 'The account will be marked active again.'}
              </DialogDescription>
            </DialogHeader>

            {error ? <ErrorBanner message={error} /> : null}

            {isActive ? (
              <div className="grid gap-1.5">
                <label htmlFor={reasonId} className="text-sm font-medium text-foreground">
                  Reason
                </label>
                <Input id={reasonId} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this account being suspended?" autoComplete="off" disabled={loading} />
              </div>
            ) : null}

            <DialogFooter>
              <Button type="button" variant="outline" disabled={loading} onClick={() => handleOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" variant={isActive ? 'destructive' : 'default'} disabled={!ready || loading}>
                {loading ? (isActive ? 'Suspending\u2026' : 'Reactivating\u2026') : heading}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
