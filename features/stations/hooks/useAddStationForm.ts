'use client';

import { useState } from 'react';
import { EMPTY_CREATE_FORM, buildCreatePayload, type CreateFormValues, type CreateTextField } from '../lib/station-create';
import { defaultOperatingHours } from '../lib/station-hours';
import type { CreatedStationRecord, CreateStationPayload, DayHours, OperatingHours } from '../types/station-record.types';

// All the state of the Add Station form. The checks live in lib/station-create.ts.
export function useAddStationForm(create: (payload: CreateStationPayload) => Promise<CreatedStationRecord | null>) {
  const [values, setValues] = useState<CreateFormValues>(EMPTY_CREATE_FORM);
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [isIndoor, setIsIndoor] = useState(true);
  const [hours, setHours] = useState<OperatingHours>(() => defaultOperatingHours());
  const [amenities, setAmenities] = useState<Set<string>>(() => new Set());
  const [validationError, setValidationError] = useState('');

  function setText(key: CreateTextField, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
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
    const result = buildCreatePayload({
      values,
      latitude,
      longitude,
      isIndoor,
      hours,
      amenityCodes: Array.from(amenities),
    });
    if ('error' in result) {
      setValidationError(result.error);
      return;
    }
    await create(result.payload);
  }

  return {
    values,
    latitude,
    longitude,
    isIndoor,
    hours,
    amenities,
    validationError,
    setText,
    setLatitude,
    setLongitude,
    setIsIndoor,
    setDayHours,
    toggleAmenity,
    submit,
  };
}

export type AddStationFormState = ReturnType<typeof useAddStationForm>;
