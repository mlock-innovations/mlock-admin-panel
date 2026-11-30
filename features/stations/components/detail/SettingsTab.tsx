'use client';

import { isDemoRecord } from '@/lib/demo';
import type { Station } from '../../types/station.types';
import { MoveToDeletedSection } from './MoveToDeletedSection';
import { StatusChangeSection } from './StatusChangeSection';

interface SettingsTabProps {
  station: Station;
  statusLoading: boolean;
  statusError: string;
  onChangeStatus: (status: string) => void;
  deleteLoading: boolean;
  deleteError: string;
  onDelete: (reason: string) => void;
}

// The Settings tab: change the station's status, or move it to deleted (recoverable).
export function SettingsTab({ station, statusLoading, statusError, onChangeStatus, deleteLoading, deleteError, onDelete }: SettingsTabProps) {
  if (isDemoRecord(station)) {
    return (
      <div className="space-y-4">
        <section aria-label="Demo station" className="rounded-2xl border bg-card p-4 shadow-xs">
          <h3 className="text-sm font-semibold">Demo station</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            This station is used for app store review. Its status cannot be changed and it cannot be moved to deleted.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <StatusChangeSection currentStatus={station.status} loading={statusLoading} error={statusError} onChange={onChangeStatus} />
      <MoveToDeletedSection
        stationName={station.name}
        totalLockers={station.total_lockers}
        loading={deleteLoading}
        error={deleteError}
        onConfirm={onDelete}
      />
    </div>
  );
}
