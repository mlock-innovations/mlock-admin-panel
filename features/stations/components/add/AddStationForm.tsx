'use client';

import ErrorBanner from '@/components/shared/ErrorBanner';
import SectionCard from '@/components/shared/SectionCard';
import TextFieldInput from '@/components/shared/TextFieldInput';
import type { AddStationFormState } from '../../hooks/useAddStationForm';
import type { AmenityType } from '../../types/station-record.types';
import { AmenitiesPicker } from '../detail/AmenitiesPicker';
import { HoursEditor } from '../detail/HoursEditor';

export const ADD_STATION_FORM_ID = 'add-station-form';

interface AddStationFormProps {
  form: AddStationFormState;
  amenityTypes: AmenityType[];
  amenitiesLoading: boolean;
  /** Problem from the server when creating failed. */
  error: string;
}

const TYPE_CHOICES: ReadonlyArray<{ indoor: boolean; label: string }> = [
  { indoor: true, label: 'Indoor' },
  { indoor: false, label: 'Outdoor' },
];

// The Add Station form. The Create station button sits in the panel footer and submits this form by its id.
export function AddStationForm({ form, amenityTypes, amenitiesLoading, error }: AddStationFormProps) {
  const { values } = form;

  return (
    <form
      id={ADD_STATION_FORM_ID}
      onSubmit={(event) => {
        event.preventDefault();
        void form.submit();
      }}
      className="space-y-4"
    >
      {form.validationError ? <ErrorBanner message={form.validationError} /> : null}
      {error ? <ErrorBanner message={error} /> : null}
      <p className="text-xs text-muted-foreground">Fields marked * are required. The station starts as inactive until you activate it.</p>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <SectionCard title="Basics">
            <div className="grid gap-4 md:grid-cols-2">
              <TextFieldInput id="add-name" label="Name *" value={values.name} onChange={(value) => form.setText('name', value)} />
              <TextFieldInput id="add-phone" label="Contact phone" inputMode="tel" value={values.contact_phone} onChange={(value) => form.setText('contact_phone', value)} />
              <div className="space-y-1.5">
                <span className="text-xs text-muted-foreground">Station type</span>
                <div role="group" aria-label="Station type" className="flex w-fit rounded-lg border border-border p-0.5">
                  {TYPE_CHOICES.map((choice) => (
                    <button
                      key={choice.label}
                      type="button"
                      aria-pressed={form.isIndoor === choice.indoor}
                      onClick={() => form.setIsIndoor(choice.indoor)}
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
              <TextFieldInput id="add-address1" label="Address line 1 *" value={values.address_line1} onChange={(value) => form.setText('address_line1', value)} />
              <TextFieldInput id="add-address2" label="Address line 2" value={values.address_line2} onChange={(value) => form.setText('address_line2', value)} />
              <TextFieldInput id="add-area" label="Area" value={values.area} onChange={(value) => form.setText('area', value)} />
              <TextFieldInput id="add-landmark" label="Landmark" value={values.landmark} onChange={(value) => form.setText('landmark', value)} />
              <TextFieldInput id="add-city" label="City *" value={values.city} onChange={(value) => form.setText('city', value)} />
              <TextFieldInput id="add-state" label="State *" value={values.state} onChange={(value) => form.setText('state', value)} />
              <TextFieldInput id="add-pincode" label="Pincode *" inputMode="numeric" value={values.pincode} onChange={(value) => form.setText('pincode', value)} />
            </div>
          </SectionCard>

          <SectionCard title="Map location">
            <div className="grid gap-4 md:grid-cols-2">
              <TextFieldInput id="add-lat" label="Latitude *" inputMode="decimal" placeholder="e.g. 22.7196" value={form.latitude} onChange={form.setLatitude} />
              <TextFieldInput id="add-lng" label="Longitude *" inputMode="decimal" placeholder="e.g. 75.8577" value={form.longitude} onChange={form.setLongitude} />
            </div>
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard title="Operating hours">
            <HoursEditor hours={form.hours} onChange={form.setDayHours} />
          </SectionCard>

          <SectionCard title="Amenities">
            <AmenitiesPicker types={amenityTypes} loading={amenitiesLoading} selected={form.amenities} onToggle={form.toggleAmenity} />
          </SectionCard>
        </div>
      </div>
    </form>
  );
}
