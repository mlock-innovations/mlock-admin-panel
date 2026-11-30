'use client';

import { useId, useState, type FormEvent } from 'react';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { COLORS } from '@/utils/constants';

interface CancelBookingSectionProps {
  /** The invoice number shown in the dialog title. */
  bookingLabel: string;
  loading: boolean;
  error: string;
  onConfirm: (reason: string) => void;
}

// Cancelling a booking needs a reason, which is saved with the cancellation.
export function CancelBookingSection({ bookingLabel, loading, error, onConfirm }: CancelBookingSectionProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const reasonId = useId();
  const ready = reason.trim() !== '';

  function handleOpenChange(next: boolean) {
    if (loading) return;
    if (!next) setReason('');
    setOpen(next);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (ready && !loading) onConfirm(reason.trim());
  }

  return (
    <section aria-label="Cancel booking" className="rounded-2xl border bg-card p-4 shadow-xs" style={{ borderColor: COLORS.dangerBorder }}>
      <h3 className="text-sm font-semibold" style={{ color: COLORS.dangerText }}>
        Cancel booking
      </h3>
      <p className="mt-2 text-sm text-muted-foreground">Cancelling ends this booking. The reason you enter is saved with the cancellation.</p>
      <div className="mt-3">
        <Button type="button" variant="destructive" size="sm" onClick={() => setOpen(true)}>
          Cancel booking
        </Button>
      </div>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <form onSubmit={handleSubmit} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Cancel booking {bookingLabel}?</DialogTitle>
              <DialogDescription>This ends the booking. Enter the reason so it is saved with the cancellation.</DialogDescription>
            </DialogHeader>

            {error ? <ErrorBanner message={error} /> : null}

            <div className="grid gap-1.5">
              <label htmlFor={reasonId} className="text-sm font-medium text-foreground">
                Reason
              </label>
              <Input id={reasonId} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this booking being cancelled?" autoComplete="off" disabled={loading} />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" disabled={loading} onClick={() => handleOpenChange(false)}>
                Keep booking
              </Button>
              <Button type="submit" variant="destructive" disabled={!ready || loading}>
                {loading ? 'Cancelling\u2026' : 'Cancel booking'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
