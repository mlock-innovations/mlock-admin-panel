'use client';

import SlideOver from '@/components/overlay/SlideOver';
import { Button } from '@/components/ui/button';
import { useAddStationForm } from '../hooks/useAddStationForm';
import { useCreateStation } from '../hooks/useCreateStation';
import { ADD_STATION_FORM_ID, AddStationForm } from './add/AddStationForm';
import { AddStationPhotosStep } from './add/AddStationPhotosStep';

interface AddStationPanelProps {
  onClose: () => void;
  onCreated: () => void;
}

export function AddStationPanel({ onClose, onCreated }: AddStationPanelProps) {
  const create = useCreateStation();
  const form = useAddStationForm(create.createStation);
  const created = create.createdStation;

  // Once the station exists, every way of closing the panel also refreshes the list.
  function finish() {
    onCreated();
    onClose();
  }

  const close = created ? finish : onClose;

  return (
    <SlideOver
      open
      onOpenChange={(open) => {
        if (!open && !create.createLoading) close();
      }}
      title={created ? 'Add photos' : 'Add station'}
      subtitle={created ? created.name : 'Create a new locker station'}
      size="wide"
      footer={
        created ? (
          <Button type="button" onClick={finish}>
            Done
          </Button>
        ) : (
          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={create.createLoading}>
              Cancel
            </Button>
            <Button type="submit" form={ADD_STATION_FORM_ID} disabled={create.createLoading}>
              {create.createLoading ? 'Creating\u2026' : 'Create station'}
            </Button>
          </div>
        )
      }
    >
      {created ? (
        <AddStationPhotosStep
          stationId={created.id}
          stationName={created.name}
          form={form}
          amenityTypes={create.amenityTypes}
        />
      ) : (
        <AddStationForm
          form={form}
          amenityTypes={create.amenityTypes}
          amenitiesLoading={create.amenityTypesLoading}
          error={create.createError}
        />
      )}
    </SlideOver>
  );
}
