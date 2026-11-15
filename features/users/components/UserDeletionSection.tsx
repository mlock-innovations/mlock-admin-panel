'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { COLORS } from '@/utils/constants';
import { formatDateOnly } from '@/utils/formatters';

/** The server needs a reason of at least this many characters, so the button waits for it. */
const MIN_REASON_LENGTH = 5;

interface UserDeletionSectionProps {
  /** When the account will be permanently deleted, as the server sent it. */
  scheduledFor: string;
  /** The customer's name, shown in the dialog title. */
  userLabel: string;
  loading: boolean;
  error: string;
  clearError: () => void;
  onRestore: (reason: string) => Promise<boolean>;
}

// Shown only for an account that is waiting out its 30-day deletion period. An admin can cancel the deletion here;
// the reason is saved in the audit log. The error is shown only inside this section's own dialog, because the same
// error state is shared with other actions.
export function UserDeletionSection({ scheduledFor, userLabel, loading, error, clearError, onRestore }: UserDeletionSectionProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const inFlight = useRef(false);
  const reasonId = useId();
  const ready = reason.trim().length >= MIN_REASON_LENGTH;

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
      const success = await onRestore(reason.trim());
      if (success) {
        setOpen(false);
        setReason('');
      }
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <section aria-label="Deletion pending" className="rounded-2xl border bg-card p-4 shadow-xs" style={{ borderColor: COLORS.dangerBorder }}>
      <h3 className="text-sm font-semibold" style={{ color: COLORS.dangerText }}>
        Deletion pending
      </h3>
      <p className="mt-2 text-sm text-muted-foreground">
        The customer asked to delete this account. It will be permanently deleted on {formatDateOnly(scheduledFor)}. The customer can also restore it
        by signing in before then.
      </p>
      <div className="mt-3">
        <Button type="button" size="sm" onClick={() => handleOpenChange(true)}>
          Restore account
        </Button>
      </div>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Restore {userLabel}?</DialogTitle>
              <DialogDescription>
                The scheduled deletion is cancelled and the account stays as it is. Enter the reason so it is saved in the audit log.
              </DialogDescription>
            </DialogHeader>

            {error ? <ErrorBanner message={error} /> : null}

            <div className="grid gap-1.5">
              <label htmlFor={reasonId} className="text-sm font-medium text-foreground">
                Reason
              </label>
              <Input
                id={reasonId}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Why is this account being restored?"
                autoComplete="off"
                disabled={loading}
              />
              <p className="text-xs text-muted-foreground">At least {MIN_REASON_LENGTH} characters.</p>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" disabled={loading} onClick={() => handleOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!ready || loading}>
                {loading ? 'Restoring\u2026' : 'Restore account'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
