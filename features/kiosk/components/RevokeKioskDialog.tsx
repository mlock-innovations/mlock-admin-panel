'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { TONE_TEXT } from '@/components/shared/tone';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { revokeKioskDevice } from '../api/kiosk.api';
import { validateRevokeReason } from '../lib/kiosk-devices-form';

interface RevokeKioskDialogProps {
  device: { id: string; name: string; stationName: string };
  onClose: () => void;
  /** Called once the server has revoked the screen, so the list can refresh. */
  onRevoked: () => void;
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message !== '' ? error.message : fallback;
}

// Revokes a kiosk screen. Mount it only while it should be open: it starts empty every time.
// The screen stops working on its next request and this cannot be undone, so a reason is required for the audit log.
export function RevokeKioskDialog({ device, onClose, onRevoked }: RevokeKioskDialogProps) {
  const [reason, setReason] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const reasonFieldId = `${useId()}-reason`;

  const reasonCheck = validateRevokeReason(reason);
  const reasonProblem = attempted && !reasonCheck.ok ? reasonCheck.problem : undefined;

  function handleOpenChange(next: boolean) {
    if (next) return;
    // Never close while the request is running: the answer would be lost.
    if (submitting) return;
    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // A second submit while one is running must never send a second revoke.
    if (inFlight.current) return;
    setAttempted(true);
    if (!reasonCheck.ok) return;
    inFlight.current = true;
    setSubmitting(true);
    setError('');
    try {
      await revokeKioskDevice(device.id, reasonCheck.value);
      onRevoked();
      onClose();
    } catch (caught) {
      setError(messageOf(caught, 'Could not revoke the screen. Please try again.'));
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Revoke &ldquo;{device.name}&rdquo;?</DialogTitle>
            <DialogDescription>
              This screen at {device.stationName} stops working on its next request. There is no way to undo this. To use that hardware
              again, register a new screen.
            </DialogDescription>
          </DialogHeader>

          {error ? <ErrorBanner message={error} /> : null}

          <div className="grid gap-1.5">
            <label htmlFor={reasonFieldId} className="text-sm font-medium text-foreground">
              Reason
            </label>
            <Input
              id={reasonFieldId}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              autoComplete="off"
              disabled={submitting}
              aria-invalid={Boolean(reasonProblem)}
            />
            {reasonProblem ? (
              <p className="text-xs" style={{ color: TONE_TEXT.danger }}>
                {reasonProblem}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">At least 5 characters. It is kept in the audit log, for example &ldquo;Screen stolen&rdquo;.</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={submitting} onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={submitting}>
              {submitting ? 'Revoking\u2026' : 'Revoke screen'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
