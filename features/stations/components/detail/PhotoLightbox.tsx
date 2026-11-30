'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff, X } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import type { StationPhoto } from '../../api/station-photos.api';
import { stepIndex } from '../../lib/photo-nav';

interface PhotoLightboxProps {
  photos: StationPhoto[];
  /** Which photo is open. Null keeps the viewer closed. */
  index: number | null;
  onIndexChange: (index: number | null) => void;
}

function LightboxImage({ url, label }: { url: string; label: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="grid h-64 w-80 place-items-center gap-2 rounded-lg bg-card text-sm text-muted-foreground">
        <ImageOff aria-hidden className="size-6" />
        Photo could not be loaded
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element -- photos come from the storage address, not from Next's image optimiser
  return <img src={url} alt={label} className="max-h-[85vh] max-w-[90vw] rounded-lg object-contain shadow-2xl" onError={() => setFailed(true)} />;
}

const ROUND_BUTTON =
  'inline-flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-ring';

// A full-screen viewer for one station photo, with next and previous.
export function PhotoLightbox({ photos, index, onIndexChange }: PhotoLightboxProps) {
  const photo = index === null ? undefined : photos[index];
  const open = index !== null && photo !== undefined;

  function step(direction: 1 | -1) {
    if (index === null) return;
    onIndexChange(stepIndex(index, photos.length, direction));
  }

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onIndexChange(null);
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[70] bg-black/85" />
        <DialogPrimitive.Content
          className="fixed inset-0 z-[70] grid place-items-center p-6 outline-none"
          onClick={(event) => {
            if (event.target === event.currentTarget) onIndexChange(null);
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft') {
              event.preventDefault();
              step(-1);
            } else if (event.key === 'ArrowRight') {
              event.preventDefault();
              step(1);
            }
          }}
        >
          <DialogPrimitive.Title className="sr-only">
            Station photo {index === null ? '' : index + 1} of {photos.length}
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">Use the arrow keys to move between photos. Press Escape to close.</DialogPrimitive.Description>

          {photo ? <LightboxImage key={photo.id} url={photo.url} label={`Station photo ${(index ?? 0) + 1}`} /> : null}

          <DialogPrimitive.Close aria-label="Close photo viewer" className={`${ROUND_BUTTON} absolute top-4 right-4`}>
            <X aria-hidden className="size-5" />
          </DialogPrimitive.Close>

          {photos.length > 1 ? (
            <>
              <button type="button" aria-label="Previous photo" onClick={() => step(-1)} className={`${ROUND_BUTTON} absolute top-1/2 left-4 -translate-y-1/2`}>
                <ChevronLeft aria-hidden className="size-5" />
              </button>
              <button type="button" aria-label="Next photo" onClick={() => step(1)} className={`${ROUND_BUTTON} absolute top-1/2 right-4 -translate-y-1/2`}>
                <ChevronRight aria-hidden className="size-5" />
              </button>
              <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-3 py-1 text-xs text-white">
                {(index ?? 0) + 1} / {photos.length}
              </span>
            </>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
