'use client';

import { useState } from 'react';
import type { StationEditPayload } from '../api/stations.api';
import { coordinateText, formFromStation, parseCoordinates, type TextField } from '../lib/station-edit';
import { defaultOperatingHours } from '../lib/station-hours';
import type { DayHours, OperatingHours } from '../types/station-record.types';
import type { Station } from '../types/station.types';

// All the state of the station edit form. It starts from the station's current values every time the form opens.
export function useStationEditForm(station: Station, save: (payload: StationEditPayload) => Promise<boolean>, onSaved: () => void) {
  const [form, setForm] = useState<StationEditPayload>(() => formFromStation(station));
  const [latitude, setLatitude] = useState(() => coordinateText(station.latitude));
  const [longitude, setLongitude] = useState(() => coordinateText(station.longitude));
  const [hours, setHours] = useState<OperatingHours>(() => station.operating_hours ?? defaultOperatingHours());
  const [amenities, setAmenities] = useState<Set<string>>(() => new Set((station.amenities ?? []).map((amenity) => amenity.code)));
  const [validationError, setValidationError] = useState('');

  function setText(key: TextField, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function setIndoor(value: boolean) {
    setForm((current) => ({ ...current, is_indoor: value }));
  }

  function setDayHours(day: keyof OperatingHours, field: keyof DayHours, value: string | boolean) {
    setHours((current) => ({ ...current, [day]: { ...current[day], [field]: value } }));
  }

  function toggleAmenity(code: string) {
    setAmenities((current) => {
      const next = new Set(current);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  }

  async function submit() {
    setValidationError('');
    const coordinates = parseCoordinates(latitude, longitude);
    if ('error' in coordinates) {
      setValidationError(coordinates.error);
      return;
    }
    const saved = await save({
      ...form,
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      operating_hours: hours,
      amenity_codes: Array.from(amenities),
    });
    if (saved) onSaved();
  }

  return {
    form,
    latitude,
    longitude,
    hours,
    amenities,
    validationError,
    setText,
    setIndoor,
    setLatitude,
    setLongitude,
    setDayHours,
    toggleAmenity,
    submit,
  };
}
