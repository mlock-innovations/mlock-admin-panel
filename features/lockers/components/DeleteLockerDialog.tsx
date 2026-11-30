'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { canConfirmLockerDelete } from '../lib/locker-detail';

interface DeleteLockerDialogProps {
  lockerNumber: string;
  loading: boolean;
  error: string;
  /** Resolves true when the locker was deleted. */
  onConfirm: () => Promise<boolean>;
  onClose: () => void;
}

// Asks for the locker number to be typed before the delete button works. Mount it only while it
// should be open, so the typed text always starts empty.
export function DeleteLockerDialog({ lockerNumber, loading, error, onConfirm, onClose }: DeleteLockerDialogProps) {
  const [typed, setTyped] = useState('');
  const [attempted, setAttempted] = useState(false);
  const inFlight = useRef(false);
  const typedId = useId();
  const ready = canConfirmLockerDelete(typed, lockerNumber);

  function handleOpenChange(next: boolean) {
    if (loading) return;
    if (!next) onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // A second submit while one is running must never delete twice.
    if (!ready || inFlight.current) return;
    inFlight.current = true;
    setAttempted(true);
    try {
      const deleted = await onConfirm();
      if (deleted) onClose();
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent>
        <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Delete locker {lockerNumber}?</DialogTitle>
            <DialogDescription>
              Customers will no longer see this locker, and it disappears from this list. Its bookings and history stay saved. This cannot be undone from the panel.
            </DialogDescription>
          </DialogHeader>

          {attempted && error ? <ErrorBanner message={error} /> : null}

          <div className="grid gap-1.5">
            <label htmlFor={typedId} className="text-sm font-medium text-foreground">
              Type <span className="font-semibold">{lockerNumber}</span> to confirm
            </label>
            <Input id={typedId} value={typed} onChange={(event) => setTyped(event.target.value)} autoComplete="off" disabled={loading} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={loading} onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={!ready || loading}>
              {loading ? 'Deleting\u2026' : 'Delete locker'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
