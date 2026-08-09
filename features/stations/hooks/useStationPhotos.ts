'use client';
import { useState, useEffect, useCallback } from 'react';
import { fetchStationPhotos, uploadStationPhotoToExisting, deleteStationPhoto } from '../api/station-photos.api';
import type { StationPhoto } from '../api/station-photos.api';

interface UseStationPhotosResult {
  photos: StationPhoto[];
  loading: boolean;
  error: string;
  uploadLoading: boolean;
  uploadError: string;
  deleteLoadingId: string | null;
  deleteError: string;
  upload: (file: File) => Promise<boolean>;
  remove: (photoId: string) => Promise<boolean>;
  refresh: () => void;
}

export function useStationPhotos(stationId: string | null): UseStationPhotosResult {
  const [photos, setPhotos] = useState<StationPhoto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [deleteLoadingId, setDeleteLoadingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState('');

  const load = useCallback(async () => {
    if (!stationId) { setPhotos([]); return; }
    setLoading(true);
    setError('');
    try {
      const data = await fetchStationPhotos(stationId);
      setPhotos(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load photos');
    } finally {
      setLoading(false);
    }
  }, [stationId]);

  useEffect(() => { void load(); }, [load]);

  const upload = useCallback(async (file: File): Promise<boolean> => {
    if (!stationId) return false;
    setUploadLoading(true);
    setUploadError('');
    try {
      await uploadStationPhotoToExisting(stationId, file);
      await load();
      setUploadLoading(false);
      return true;
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload photo');
      setUploadLoading(false);
      return false;
    }
  }, [stationId, load]);

  const remove = useCallback(async (photoId: string): Promise<boolean> => {
    if (!stationId) return false;
    setDeleteLoadingId(photoId);
    setDeleteError('');
    try {
      await deleteStationPhoto(stationId, photoId);
      await load();
      setDeleteLoadingId(null);
      return true;
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete photo');
      setDeleteLoadingId(null);
      return false;
    }
  }, [stationId, load]);

  return {
    photos, loading, error,
    uploadLoading, uploadError,
    deleteLoadingId, deleteError,
    upload, remove, refresh: load,
  };
}
