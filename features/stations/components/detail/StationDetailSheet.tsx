'use client';

import { useState } from 'react';
import { MapPin } from 'lucide-react';
import SlideOver from '@/components/overlay/SlideOver';
import ErrorBanner from '@/components/shared/ErrorBanner';
import IconTile from '@/components/shared/IconTile';
import StatusBadge from '@/components/shared/StatusBadge';
import ToneTag from '@/components/shared/ToneTag';
import { isDemoRecord } from '@/lib/demo';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LockerDetailSheet } from '@/features/lockers/components/LockerDetailSheet';
import { useCan } from '@/lib/use-can';
import { useStationDetail } from '../../hooks/useStationDetail';
import { useStationPhotos } from '../../hooks/useStationPhotos';
import { describeHeartbeat } from '../../lib/heartbeat';
import { stationStatusVariant, stationSubtitle, stationTone } from '../../lib/station-display';
import { ContactNetworkCard } from './ContactNetworkCard';
import { LockersInUseCard } from './LockersInUseCard';
import { LockersTab } from './LockersTab';
import { OverviewTab } from './OverviewTab';
import { SettingsTab } from './SettingsTab';
import { StationEditForm } from './StationEditForm';
import { StationPhotosCard } from './StationPhotosCard';

interface StationDetailSheetProps {
  stationId: string;
  onClose: () => void;
  onStatusChanged: () => void;
}

const TAB_TRIGGER_CLASS = 'flex-none px-3';

// The station detail: a wide slide-over with the station at a glance on the left and tabs on the right.
export function StationDetailSheet({ stationId, onClose, onStatusChanged }: StationDetailSheetProps) {
  const {
    detail,
    loading,
    error,
    refresh,
    statusLoading,
    statusError,
    changeStatus,
    deleteLoading,
    deleteError,
    moveToDeleted,
    editLoading,
    editError,
    editDetails,
  } = useStationDetail(stationId);
  const photos = useStationPhotos(stationId);
  const canChangeStation = useCan('stations.change');
  const [selectedLockerId, setSelectedLockerId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const station = detail?.station ?? null;
  const lockers = detail?.lockers ?? [];
  const heartbeat = station ? describeHeartbeat(station.last_heartbeat_at, station.status) : null;

  async function handleStatusChange(next: string): Promise<void> {
    const changed = await changeStatus(next);
    if (changed) onStatusChanged();
  }

  async function handleDelete(reason: string): Promise<void> {
    const deleted = await moveToDeleted(reason);
    if (deleted) {
      onStatusChanged();
      onClose();
    }
  }

  return (
    <SlideOver
      open
      onOpenChange={(open) => {
        // While editing, Esc and outside clicks are ignored so changes are not lost by accident. Use Cancel first.
        if (!open && !isEditing) onClose();
      }}
      size="wide"
      bare
      footer={
        station && !isEditing && canChangeStation ? (
          <Button type="button" onClick={() => setIsEditing(true)}>
            Edit station
          </Button>
        ) : undefined
      }
      leading={station ? <IconTile icon={MapPin} tone={stationTone(station.status)} size={44} /> : undefined}
      title={station?.name ?? 'Station'}
      subtitle={station ? stationSubtitle(station) || undefined : undefined}
      headerExtra={
        station && heartbeat ? (
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={stationStatusVariant(station.status)} label={station.status} />
            {isDemoRecord(station) ? <ToneTag tone="warning">Demo station</ToneTag> : null}
            <ToneTag tone={heartbeat.tone}>Heartbeat: {heartbeat.text}</ToneTag>
          </div>
        ) : undefined
      }
    >
      {error ? (
        <div className="p-5">
          <ErrorBanner message={error} />
        </div>
      ) : !station ? (
        <div className="space-y-4 p-5" aria-busy={loading}>
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
          <aside className="space-y-4 border-b border-border bg-muted/30 p-5 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
            <LockersInUseCard station={station} />
            <ContactNetworkCard station={station} />
            <StationPhotosCard photos={photos} />
          </aside>
          <div className="p-5 lg:min-h-0 lg:overflow-y-auto">
            {isEditing ? (
              <StationEditForm
                station={station}
                saving={editLoading}
                saveError={editError}
                onSave={editDetails}
                onSaved={() => {
                  setIsEditing(false);
                  onStatusChanged();
                }}
                onCancel={() => setIsEditing(false)}
              />
            ) : (
            <Tabs defaultValue="overview">
              <TabsList variant="line" className="w-full justify-start border-b border-border">
                <TabsTrigger value="overview" className={TAB_TRIGGER_CLASS}>
                  Overview
                </TabsTrigger>
                <TabsTrigger value="lockers" className={TAB_TRIGGER_CLASS}>
                  Lockers ({lockers.length})
                </TabsTrigger>
                <TabsTrigger value="settings" className={TAB_TRIGGER_CLASS}>
                  Settings
                </TabsTrigger>
              </TabsList>
              <TabsContent value="overview" className="pt-4">
                <OverviewTab station={station} />
              </TabsContent>
              <TabsContent value="lockers" className="pt-4">
                <LockersTab
                  stationId={stationId}
                  lockers={lockers}
                  selectedId={selectedLockerId}
                  onSelect={setSelectedLockerId}
                  onChanged={refresh}
                  isDemoStation={station ? isDemoRecord(station) : false}
                />
              </TabsContent>
              <TabsContent value="settings" className="pt-4">
                {canChangeStation ? (
                  <SettingsTab
                    station={station}
                    statusLoading={statusLoading}
                    statusError={statusError}
                    onChangeStatus={(status) => void handleStatusChange(status)}
                    deleteLoading={deleteLoading}
                    deleteError={deleteError}
                    onDelete={(reason) => void handleDelete(reason)}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">Your role can view this station but not change it.</p>
                )}
              </TabsContent>
            </Tabs>
            )}
          </div>
        </div>
      )}

      {/* The locker sheet is mounted inside this sheet so the two stack: focus and Esc go to the top one. */}
      {selectedLockerId ? (
        <LockerDetailSheet key={selectedLockerId} lockerId={selectedLockerId} onClose={() => setSelectedLockerId(null)} onChanged={refresh} />
      ) : null}
    </SlideOver>
  );
}
