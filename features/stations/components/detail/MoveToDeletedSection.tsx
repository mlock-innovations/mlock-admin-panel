'use client';

import { useId, useState, type FormEvent } from 'react';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { COLORS } from '@/utils/constants';
import { MIN_DELETE_REASON_LENGTH, canConfirmDelete } from '../../lib/station-delete';

interface MoveToDeletedSectionProps {
  stationName: string;
  totalLockers: number;
  loading: boolean;
  error: string;
  onConfirm: (reason: string) => void;
}

// The danger zone. Nothing is erased: the station is hidden and can be recovered from the Deleted view.
// The admin must type the station's name and give a reason before the button works.
export function MoveToDeletedSection({ stationName, totalLockers, loading, error, onConfirm }: MoveToDeletedSectionProps) {
  const [open, setOpen] = useState(false);
  const [typedName, setTypedName] = useState('');
  const [reason, setReason] = useState('');
  const nameId = useId();
  const reasonId = useId();
  const ready = canConfirmDelete({ typedName, stationName, reason });
  const lockerWord = totalLockers === 1 ? 'locker' : 'lockers';

  function handleOpenChange(next: boolean) {
    if (loading) return;
    if (!next) {
      setTypedName('');
      setReason('');
    }
    setOpen(next);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (ready && !loading) onConfirm(reason);
  }

  return (
    <section aria-label="Danger zone" className="rounded-2xl border bg-card p-4 shadow-xs" style={{ borderColor: COLORS.dangerBorder }}>
      <h3 className="text-sm font-semibold" style={{ color: COLORS.dangerText }}>
        Danger zone
      </h3>
      <p className="mt-2 text-sm text-muted-foreground">
        Moving a station to deleted hides it from customers and from this list. Nothing is erased: its {totalLockers} {lockerWord}, bookings and
        history stay saved, and you can recover it later from the Deleted view.
      </p>
      <div className="mt-3">
        <Button type="button" variant="destructive" size="sm" onClick={() => setOpen(true)}>
          Move to deleted
        </Button>
      </div>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <form onSubmit={handleSubmit} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Move {stationName} to deleted?</DialogTitle>
              <DialogDescription>
                Customers will stop seeing this station. It cannot be moved while it has active bookings. You can recover it afterwards; it comes back as inactive.
              </DialogDescription>
            </DialogHeader>

            {error ? <ErrorBanner message={error} /> : null}

            <div className="grid gap-1.5">
              <label htmlFor={nameId} className="text-sm font-medium text-foreground">
                Type <span className="font-semibold">{stationName}</span> to confirm
              </label>
              <Input id={nameId} value={typedName} onChange={(e) => setTypedName(e.target.value)} autoComplete="off" disabled={loading} />
            </div>

            <div className="grid gap-1.5">
              <label htmlFor={reasonId} className="text-sm font-medium text-foreground">
                Reason
              </label>
              <Input
                id={reasonId}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={`At least ${MIN_DELETE_REASON_LENGTH} characters`}
                autoComplete="off"
                disabled={loading}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" disabled={loading} onClick={() => handleOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={!ready || loading}>
                {loading ? 'Moving\u2026' : 'Move to deleted'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
