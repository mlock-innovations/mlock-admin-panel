'use client';

import SectionCard from '@/components/shared/SectionCard';
import ToneTag from '@/components/shared/ToneTag';
import type { AddStationFormState } from '../../hooks/useAddStationForm';
import { useStationPhotos } from '../../hooks/useStationPhotos';
import { summarizeHours } from '../../lib/hours-summary';
import type { AmenityType } from '../../types/station-record.types';
import { StationPhotosCard } from '../detail/StationPhotosCard';

interface AddStationPhotosStepProps {
  stationId: string;
  stationName: string;
  form: AddStationFormState;
  amenityTypes: AmenityType[];
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-2 first:pt-0 last:pb-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium text-foreground">{value}</dd>
    </div>
  );
}

// The second screen of Add Station: what was created on the left, photos on the right.
export function AddStationPhotosStep({ stationId, stationName, form, amenityTypes }: AddStationPhotosStepProps) {
  const photos = useStationPhotos(stationId);
  const { values } = form;

  const address = [values.address_line1, values.address_line2, values.area]
    .map((part) => part.trim())
    .filter((part) => part !== '')
    .join(', ');
  const amenityNames = amenityTypes.filter((type) => form.amenities.has(type.code)).map((type) => type.display_name);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="space-y-4">
        <SectionCard title="Station created">
          <div className="space-y-2">
            <p className="flex flex-wrap items-center gap-2 text-sm">
              <span>&ldquo;{stationName}&rdquo; was created.</span>
              <ToneTag tone="warning">inactive</ToneTag>
            </p>
            <p className="text-xs text-muted-foreground">
              It starts as inactive. Add photos, then activate it from the station panel.
            </p>
          </div>
        </SectionCard>

        <SectionCard title="Details">
          <dl className="divide-y divide-border text-sm">
            <Row label="Address" value={address} />
            <Row label="City" value={`${values.city.trim()}, ${values.state.trim()} ${values.pincode.trim()}`} />
            {values.contact_phone.trim() !== '' ? <Row label="Contact phone" value={values.contact_phone.trim()} /> : null}
            <Row label="Type" value={form.isIndoor ? 'Indoor' : 'Outdoor'} />
            <Row label="Coordinates" value={`${form.latitude.trim()}, ${form.longitude.trim()}`} />
            <Row label="Operating hours" value={summarizeHours(form.hours)} />
            <Row label="Amenities" value={amenityNames.length > 0 ? amenityNames.join(', ') : 'None'} />
          </dl>
        </SectionCard>
      </div>

      <StationPhotosCard photos={photos} />
    </div>
  );
}
