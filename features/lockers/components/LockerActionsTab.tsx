'use client';

import { useState } from 'react';
import ErrorBanner from '@/components/shared/ErrorBanner';
import SectionCard from '@/components/shared/SectionCard';
import { TONE_TEXT } from '@/components/shared/tone';
import { Button } from '@/components/ui/button';
import { isDemoRecord } from '@/lib/demo';
import { lockerActionRules } from '../lib/locker-detail';
import { ADMIN_SETTABLE_STATUSES, capitalise } from '../lib/locker-display';
import type { LockerPatch } from '../lib/locker-form';
import type { LockerWithStation } from '../types/locker.types';
import { DeleteLockerDialog } from './DeleteLockerDialog';
import { EditLockerDialog } from './EditLockerDialog';

interface LockerActionsTabProps {
  locker: LockerWithStation;
  hasCurrentBooking: boolean;
  statusLoading: boolean;
  statusError: string;
  onChangeStatus: (status: string) => Promise<boolean>;
  editLoading: boolean;
  editError: string;
  onEdit: (patch: LockerPatch) => Promise<boolean>;
  deleteLoading: boolean;
  deleteError: string;
  onDelete: () => Promise<boolean>;
}

// Everything an admin can do to one locker: set its status, edit its details, delete it.
// What is allowed comes from lockerActionRules, so a locker a customer has can't be freed or deleted.
export function LockerActionsTab({
  locker,
  hasCurrentBooking,
  statusLoading,
  statusError,
  onChangeStatus,
  editLoading,
  editError,
  onEdit,
  deleteLoading,
  deleteError,
  onDelete,
}: LockerActionsTabProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<string | null>(null);
  const rules = lockerActionRules(locker.status, hasCurrentBooking);

  async function handleStatus(status: string): Promise<void> {
    setPendingStatus(status);
    try {
      await onChangeStatus(status);
    } finally {
      setPendingStatus(null);
    }
  }

  if (isDemoRecord(locker)) {
    return (
      <div className="space-y-4">
        <SectionCard title="Demo locker">
          <p className="text-sm text-muted-foreground">
            This locker belongs to a demo station used for app store review. Its status and details cannot be changed, and it cannot be deleted.
          </p>
        </SectionCard>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SectionCard title="Status">
        <p className="text-sm text-muted-foreground">
          Choose whether customers can book this locker. Occupied and Reserved are set automatically when someone books it, so they are not offered here.
        </p>
        {rules.statusNote ? (
          <p className="mt-3 text-sm" style={{ color: TONE_TEXT.warning }}>
            {rules.statusNote}
          </p>
        ) : null}
        {statusError ? (
          <div className="mt-3">
            <ErrorBanner message={statusError} />
          </div>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-2">
          {ADMIN_SETTABLE_STATUSES.map((status) => {
            const current = locker.status === status;
            return (
              <Button
                key={status}
                type="button"
                size="sm"
                variant={current ? 'default' : 'outline'}
                aria-pressed={current}
                disabled={current || !rules.canChangeStatus || statusLoading}
                onClick={() => void handleStatus(status)}
              >
                {statusLoading && pendingStatus === status ? 'Saving\u2026' : capitalise(status)}
              </Button>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard title="Locker details">
        <p className="text-sm text-muted-foreground">Change the locker number, size, position, dimensions or hardware unit ID.</p>
        <div className="mt-3">
          <Button type="button" size="sm" variant="outline" onClick={() => setEditOpen(true)}>
            Edit locker
          </Button>
        </div>
      </SectionCard>

      <SectionCard title="Delete locker">
        <p className="text-sm text-muted-foreground">Hides this locker from customers and from the list. Its bookings and history stay saved.</p>
        {rules.deleteNote ? (
          <p className="mt-3 text-sm" style={{ color: TONE_TEXT.warning }}>
            {rules.deleteNote}
          </p>
        ) : null}
        <div className="mt-3">
          <Button type="button" size="sm" variant="destructive" disabled={!rules.canDelete} onClick={() => setDeleteOpen(true)}>
            Delete locker
          </Button>
        </div>
      </SectionCard>

      {editOpen ? <EditLockerDialog locker={locker} loading={editLoading} error={editError} onSave={onEdit} onClose={() => setEditOpen(false)} /> : null}
      {deleteOpen ? (
        <DeleteLockerDialog lockerNumber={locker.locker_number} loading={deleteLoading} error={deleteError} onConfirm={onDelete} onClose={() => setDeleteOpen(false)} />
      ) : null}
    </div>
  );
}
