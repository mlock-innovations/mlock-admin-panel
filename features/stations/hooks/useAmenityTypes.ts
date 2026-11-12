'use client';
import { useState, useEffect } from 'react';
import { fetchAmenityTypes } from '../api/stations.api';
import type { AmenityType } from '../types/station-record.types';

interface UseAmenityTypesResult {
  amenityTypes: AmenityType[];
  loading: boolean;
}

// Shared by AddStationPanel (creation) and StationDetailPanel (edit) so the
// amenity-catalog fetch isn't duplicated between the two forms.
export function useAmenityTypes(): UseAmenityTypesResult {
  const [amenityTypes, setAmenityTypes] = useState<AmenityType[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetchAmenityTypes()
      .then(setAmenityTypes)
      .catch(() => setAmenityTypes([]))
      .finally(() => setLoading(false));
  }, []);

  return { amenityTypes, loading };
}
