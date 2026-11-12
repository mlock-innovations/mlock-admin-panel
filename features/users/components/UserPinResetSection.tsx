'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import ErrorBanner from '@/components/shared/ErrorBanner';
import SectionCard from '@/components/shared/SectionCard';
import { TONE_SOFT_BG } from '@/components/shared/tone';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { MIN_PIN_RESET_REASON_LENGTH, isPinResetReasonValid } from '../lib/user-detail';
import type { ResetStoragePinResult } from '../types/user.types';

interface UserPinResetSectionProps {
  /** The temporary PIN to show, or null. It is held by the parent so it survives switching tabs. */
  pinResult: ResetStoragePinResult | null;
  onPinResultChange: (result: ResetStoragePinResult | null) => void;
  resetPin: (reason: string) => Promise<ResetStoragePinResult | null>;
  loading: boolean;
  error: string;
  clearError: () => void;
}

// Support flow for a customer who forgot their storage PIN while their phone is in a locker.
export function UserPinResetSection({ pinResult, onPinResultChange, resetPin, loading, error, clearError }: UserPinResetSectionProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const inFlight = useRef(false);
  const reasonId = useId();
  const ready = isPinResetReasonValid(reason);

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
      const result = await resetPin(reason.trim());
      if (result) {
        onPinResultChange(result);
        setOpen(false);
        setReason('');
      }
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <SectionCard title="Storage PIN">
      {pinResult ? (
        <div className="rounded-xl p-4" style={{ background: TONE_SOFT_BG.warning }}>
          <p className="text-sm text-muted-foreground">Temporary PIN. Read this to the customer now.</p>
          <p className="mt-2 font-mono text-3xl font-bold tracking-[0.3em] text-foreground" aria-label="Temporary PIN">
            {pinResult.temporaryPin}
          </p>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            It is shown only once and is not stored anywhere readable. The customer must change it in the app after getting their phone back.{' '}
            {pinResult.openPhoneBookingIds.length > 0
              ? `Open phone bookings found: ${pinResult.openPhoneBookingIds.length}.`
              : 'No open phone booking was found for this customer.'}
          </p>
          <div className="mt-3">
            <Button type="button" variant="outline" size="sm" onClick={() => onPinResultChange(null)}>
              Done, hide PIN
            </Button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Use this when a customer has forgotten their PIN and cannot use the app because their phone is in the locker. Confirm their identity and active booking first. A new
            temporary PIN replaces the old one. The action is saved to the audit trail, and the PIN itself is never logged.
          </p>
          <div className="mt-3">
            <Button type="button" variant="outline" size="sm" onClick={() => handleOpenChange(true)}>
              Reset forgotten PIN
            </Button>
          </div>
        </>
      )}

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Generate a temporary PIN?</DialogTitle>
              <DialogDescription>The old PIN stops working. Enter why, for example how you confirmed the customer&apos;s identity.</DialogDescription>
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
                placeholder="e.g. Forgot PIN, phone in locker A04, identity confirmed by phone number"
                autoComplete="off"
                disabled={loading}
              />
              <p className="text-xs text-muted-foreground">At least {MIN_PIN_RESET_REASON_LENGTH} characters.</p>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" disabled={loading} onClick={() => handleOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!ready || loading}>
                {loading ? 'Generating\u2026' : 'Generate temporary PIN'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </SectionCard>
  );
}
