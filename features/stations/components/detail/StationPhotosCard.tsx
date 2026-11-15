'use client';

import { useState, type ChangeEvent } from 'react';
import { ImagePlus } from 'lucide-react';
import ErrorBanner from '@/components/shared/ErrorBanner';
import type { useStationPhotos } from '../../hooks/useStationPhotos';
import { PhotoLightbox } from './PhotoLightbox';
import { PhotoThumb } from './PhotoThumb';
import { useCan } from '@/lib/use-can';

type PhotosState = ReturnType<typeof useStationPhotos>;

// The station's photos, with add, remove and a larger view. All data behaviour comes from the useStationPhotos hook.
export function StationPhotosCard({ photos: state }: { photos: PhotosState }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const canChange = useCan('stations.change');

  async function handleSelected(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    await state.upload(file);
    input.value = '';
  }

  return (
    <section aria-label="Photos" className="rounded-2xl border border-border bg-card p-4 shadow-xs">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Photos</h3>
        {canChange ? (
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-primary has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
            <ImagePlus aria-hidden className="size-4" />
            {state.uploadLoading ? 'Uploading\u2026' : 'Add photo'}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              disabled={state.uploadLoading}
              onChange={(event) => void handleSelected(event)}
            />
          </label>
        ) : null}
      </div>

      <div className="mt-3 space-y-2">
        {state.error ? <ErrorBanner message={state.error} /> : null}
        {state.uploadError ? <ErrorBanner message={state.uploadError} /> : null}
        {state.deleteError ? <ErrorBanner message={state.deleteError} /> : null}
      </div>

      {state.loading ? (
        <p className="mt-3 text-xs text-muted-foreground">Loading photos{'\u2026'}</p>
      ) : state.photos.length === 0 ? (
        <p className="mt-3 text-xs text-muted-foreground">No photos yet.</p>
      ) : (
        <ul className="mt-3 grid grid-cols-3 gap-2">
          {state.photos.map((photo, index) => (
            <li key={photo.id}>
              <PhotoThumb
                url={photo.url}
                removing={state.deleteLoadingId === photo.id}
                canRemove={canChange}
                onOpen={() => setOpenIndex(index)}
                onRemove={() => void state.remove(photo.id)}
              />
            </li>
          ))}
        </ul>
      )}

      <PhotoLightbox photos={state.photos} index={openIndex} onIndexChange={setOpenIndex} />
    </section>
  );
}
