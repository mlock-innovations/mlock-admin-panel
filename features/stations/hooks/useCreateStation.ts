'use client';
import { useState, useEffect, useCallback } from 'react';
import { createStationRecord, uploadStationPhoto, fetchAmenityTypes } from '../api/station-records.api';
import type { CreateStationPayload, CreatedStationRecord, AmenityType } from '../types/station-record.types';

interface UseCreateStationResult {
  amenityTypes: AmenityType[];
  amenityTypesLoading: boolean;
  createLoading: boolean;
  createError: string;
  createdStation: CreatedStationRecord | null;
  createStation: (payload: CreateStationPayload) => Promise<CreatedStationRecord | null>;
  photoUploadLoading: boolean;
  photoUploadError: string;
  uploadPhoto: (stationId: string, file: File) => Promise<boolean>;
  reset: () => void;
}

export function useCreateStation(): UseCreateStationResult {
  const [amenityTypes, setAmenityTypes] = useState<AmenityType[]>([]);
  const [amenityTypesLoading, setAmenityTypesLoading] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createdStation, setCreatedStation] = useState<CreatedStationRecord | null>(null);
  const [photoUploadLoading, setPhotoUploadLoading] = useState(false);
  const [photoUploadError, setPhotoUploadError] = useState('');

  useEffect(() => {
    setAmenityTypesLoading(true);
    fetchAmenityTypes()
      .then(setAmenityTypes)
      .catch(() => setAmenityTypes([]))
      .finally(() => setAmenityTypesLoading(false));
  }, []);

  const createStation = useCallback(async (payload: CreateStationPayload): Promise<CreatedStationRecord | null> => {
    setCreateLoading(true);
    setCreateError('');
    try {
      const station = await createStationRecord(payload);
      setCreatedStation(station);
      setCreateLoading(false);
      return station;
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create station');
      setCreateLoading(false);
      return null;
    }
  }, []);

  const uploadPhoto = useCallback(async (stationId: string, file: File): Promise<boolean> => {
    setPhotoUploadLoading(true);
    setPhotoUploadError('');
    try {
      await uploadStationPhoto(stationId, file);
      setPhotoUploadLoading(false);
      return true;
    } catch (err) {
      setPhotoUploadError(err instanceof Error ? err.message : 'Failed to upload photo');
      setPhotoUploadLoading(false);
      return false;
    }
  }, []);

  const reset = useCallback(() => {
    setCreatedStation(null);
    setCreateError('');
    setPhotoUploadError('');
  }, []);

  return {
    amenityTypes, amenityTypesLoading,
    createLoading, createError, createdStation, createStation,
    photoUploadLoading, photoUploadError, uploadPhoto,
    reset,
  };
}
