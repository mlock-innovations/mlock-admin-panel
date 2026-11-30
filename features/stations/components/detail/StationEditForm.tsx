'use client';

import ErrorBanner from '@/components/shared/ErrorBanner';
import PasswordField from '@/components/shared/PasswordField';
import SectionCard from '@/components/shared/SectionCard';
import TextFieldInput from '@/components/shared/TextFieldInput';
import { Button } from '@/components/ui/button';
import type { StationEditPayload } from '../../api/stations.api';
import { useAmenityTypes } from '../../hooks/useAmenityTypes';
import { useStationEditForm } from '../../hooks/useStationEditForm';
import type { Station } from '../../types/station.types';
import { AmenitiesPicker } from './AmenitiesPicker';
import { HoursEditor } from './HoursEditor';

interface StationEditFormProps {
  station: Station;
  saving: boolean;
  saveError: string;
  onSave: (payload: StationEditPayload) => Promise<boolean>;
  onSaved: () => void;
  onCancel: () => void;
}

const TYPE_CHOICES: ReadonlyArray<{ indoor: boolean; label: string }> = [
  { indoor: true, label: 'Indoor' },
  { indoor: false, label: 'Outdoor' },
];

// Edit every detail of a station. Nothing is saved until Save changes is pressed.
export function StationEditForm({ station, saving, saveError, onSave, onSaved, onCancel }: StationEditFormProps) {
  const edit = useStationEditForm(station, onSave, onSaved);
  const { amenityTypes, loading: amenitiesLoading } = useAmenityTypes();
  const { form } = edit;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void edit.submit();
      }}
      className="space-y-4"
    >
      {edit.validationError ? <ErrorBanner message={edit.validationError} /> : null}
      {saveError ? <ErrorBanner message={saveError} /> : null}

      <SectionCard title="Basics">
        <div className="grid gap-4 md:grid-cols-2">
          <TextFieldInput id="edit-name" label="Name" value={form.name ?? ''} onChange={(value) => edit.setText('name', value)} />
          <TextFieldInput id="edit-phone" label="Contact phone" inputMode="tel" value={form.contact_phone ?? ''} onChange={(value) => edit.setText('contact_phone', value)} />
          <div className="space-y-1.5">
            <span className="text-xs text-muted-foreground">Station type</span>
            <div role="group" aria-label="Station type" className="flex w-fit rounded-lg border border-border p-0.5">
              {TYPE_CHOICES.map((choice) => (
                <button
                  key={choice.label}
                  type="button"
                  aria-pressed={Boolean(form.is_indoor) === choice.indoor}
                  onClick={() => edit.setIndoor(choice.indoor)}
                  className="rounded-md px-3 py-1 text-sm text-muted-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  {choice.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Address">
        <div className="grid gap-4 md:grid-cols-2">
          <TextFieldInput id="edit-address1" label="Address line 1" value={form.address_line1 ?? ''} onChange={(value) => edit.setText('address_line1', value)} />
          <TextFieldInput id="edit-address2" label="Address line 2" value={form.address_line2 ?? ''} onChange={(value) => edit.setText('address_line2', value)} />
          <TextFieldInput id="edit-area" label="Area" value={form.area ?? ''} onChange={(value) => edit.setText('area', value)} />
          <TextFieldInput id="edit-landmark" label="Landmark" value={form.landmark ?? ''} onChange={(value) => edit.setText('landmark', value)} />
          <TextFieldInput id="edit-city" label="City" value={form.city ?? ''} onChange={(value) => edit.setText('city', value)} />
          <TextFieldInput id="edit-state" label="State" value={form.state ?? ''} onChange={(value) => edit.setText('state', value)} />
          <TextFieldInput id="edit-pincode" label="Pincode" inputMode="numeric" value={form.pincode ?? ''} onChange={(value) => edit.setText('pincode', value)} />
        </div>
      </SectionCard>

      <SectionCard title="Map location">
        <div className="grid gap-4 md:grid-cols-2">
          <TextFieldInput id="edit-lat" label="Latitude" inputMode="decimal" placeholder="e.g. 22.7196" value={edit.latitude} onChange={edit.setLatitude} />
          <TextFieldInput id="edit-lng" label="Longitude" inputMode="decimal" placeholder="e.g. 75.8577" value={edit.longitude} onChange={edit.setLongitude} />
        </div>
      </SectionCard>

      <SectionCard title="Network">
        <div className="grid gap-4 md:grid-cols-2">
          <TextFieldInput id="edit-ssid" label="WiFi name" value={form.wifi_ssid ?? ''} onChange={(value) => edit.setText('wifi_ssid', value)} />
          <PasswordField id="edit-wifi-password" label="WiFi password" value={form.wifi_password ?? ''} onChange={(value) => edit.setText('wifi_password', value)} />
        </div>
      </SectionCard>

      <SectionCard title="Operating hours">
        <HoursEditor hours={edit.hours} onChange={edit.setDayHours} />
      </SectionCard>

      <SectionCard title="Amenities">
        <AmenitiesPicker types={amenityTypes} loading={amenitiesLoading} selected={edit.amenities} onToggle={edit.toggleAmenity} />
      </SectionCard>

      <div className="sticky bottom-0 z-10 -mx-5 -mb-5 flex items-center justify-end gap-2 border-t border-border bg-popover/90 p-4 backdrop-blur">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving\u2026' : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}
