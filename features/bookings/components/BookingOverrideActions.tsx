// ─── BookingOverrideActions ───────────────────────────────────────────────────
// Override actions for a booking — force complete and force unlock.
// These are admin-only actions that bypass the normal booking flow. Each one
// asks for a reason in a dialog before anything is sent.
// Shown in the Actions tab of the booking detail.

'use client';

import { useId, useState, type FormEvent } from 'react';
import { Check, DoorOpen } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import ErrorBanner from '@/components/shared/ErrorBanner';
import IconTile from '@/components/shared/IconTile';
import type { Tone } from '@/components/shared/tone';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { CANCELLABLE_BOOKING_STATUSES } from '@/utils/constants';
import type { BookingStatus } from '@/utils/constants';

interface BookingOverrideActionsProps {
  bookingId: string;
  bookingStatus: string;
  lockerId: string;
  stationId: string;
  actionLoading: boolean;
  actionError: string;
  onForceComplete: (payload: { reason: string }) => Promise<boolean>;
  onForceUnlock: (payload: { reason: string; admin_note: string }) => Promise<boolean>;
  onActionSuccess: () => void;
  clearActionError: () => void;
}

type ActionKey = 'force-complete' | 'force-unlock';

interface ActionConfig {
  label: string;
  description: string;
  buttonLabel: string;
  confirmingLabel: string;
  tone: Tone;
  icon: LucideIcon;
}

const ACTION_KEYS: ActionKey[] = ['force-complete', 'force-unlock'];

const ACTIONS: Record<ActionKey, ActionConfig> = {
  'force-complete': {
    label: 'Force complete',
    description: 'Mark this booking as completed immediately. Frees the locker. Use when user has collected items but system did not register checkout.',
    buttonLabel: 'Confirm force complete',
    confirmingLabel: 'Completing\u2026',
    tone: 'warning',
    icon: Check,
  },
  'force-unlock': {
    label: 'Force unlock locker',
    description: 'Send an emergency unlock command to the locker hardware. Use when a user is physically unable to open their locker.',
    buttonLabel: 'Send unlock command',
    confirmingLabel: 'Sending\u2026',
    tone: 'info',
    icon: DoorOpen,
  },
};

const TEXTAREA_CLASS =
  'w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50';

export function BookingOverrideActions({
  bookingStatus,
  actionLoading,
  actionError,
  onForceComplete,
  onForceUnlock,
  onActionSuccess,
  clearActionError,
}: BookingOverrideActionsProps) {
  const [open, setOpen] = useState(false);
  const [activeAction, setActiveAction] = useState<ActionKey>('force-complete');
  const [reason, setReason] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const reasonId = useId();
  const noteId = useId();

  const canOverride = CANCELLABLE_BOOKING_STATUSES.includes(bookingStatus as BookingStatus);

  if (!canOverride) return null;

  function openAction(action: ActionKey) {
    setActiveAction(action);
    setReason('');
    setAdminNote('');
    clearActionError();
    setOpen(true);
  }

  function closeAction() {
    setOpen(false);
    setReason('');
    setAdminNote('');
    clearActionError();
  }

  function handleOpenChange(next: boolean) {
    if (actionLoading) return;
    if (!next) closeAction();
  }

  async function handleSubmit() {
    if (!reason.trim()) return;
    let success = false;
    if (activeAction === 'force-complete') {
      success = await onForceComplete({ reason: reason.trim() });
    } else if (activeAction === 'force-unlock') {
      success = await onForceUnlock({ reason: reason.trim(), admin_note: adminNote.trim() });
    }
    if (success) {
      onActionSuccess();
      closeAction();
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void handleSubmit();
  }

  const config = ACTIONS[activeAction];
  const ready = reason.trim() !== '';

  return (
    <section aria-label="Override actions" className="space-y-3">
      <p className="text-xs leading-relaxed text-muted-foreground">
        These actions bypass the normal booking flow. Every action is logged to the audit trail with your admin ID.
      </p>

      {ACTION_KEYS.map((key) => {
        const item = ACTIONS[key];
        return (
          <div key={key} className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
            <IconTile icon={item.icon} tone={item.tone} size={36} />
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-foreground">{item.label}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
              <div className="mt-3">
                <Button type="button" variant="outline" size="sm" disabled={actionLoading} onClick={() => openAction(key)}>
                  {item.label}
                </Button>
              </div>
            </div>
          </div>
        );
      })}

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <form onSubmit={handleFormSubmit} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>{config.label}?</DialogTitle>
              <DialogDescription>{config.description}</DialogDescription>
            </DialogHeader>

            {actionError ? <ErrorBanner message={actionError} /> : null}

            <div className="grid gap-1.5">
              <label htmlFor={reasonId} className="text-sm font-medium text-foreground">
                Reason
              </label>
              <textarea
                id={reasonId}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Describe why this override is necessary…"
                rows={3}
                disabled={actionLoading}
                className={TEXTAREA_CLASS}
              />
            </div>

            {activeAction === 'force-unlock' ? (
              <div className="grid gap-1.5">
                <label htmlFor={noteId} className="text-sm font-medium text-foreground">
                  Admin note (optional)
                </label>
                <Input
                  id={noteId}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="e.g. User called support, locker not responding"
                  autoComplete="off"
                  disabled={actionLoading}
                />
              </div>
            ) : null}

            <DialogFooter>
              <Button type="button" variant="outline" disabled={actionLoading} onClick={() => handleOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!ready || actionLoading}>
                {actionLoading ? config.confirmingLabel : config.buttonLabel}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
