'use client';

import { useState } from 'react';
import { ImageOff, X } from 'lucide-react';

interface PhotoThumbProps {
  url: string;
  removing: boolean;
  onOpen: () => void;
  onRemove: () => void;
  /** False hides the Remove button from admins who may not change stations. */
  canRemove: boolean;
}

// One photo tile. Click it to see the photo larger. If the picture cannot be loaded it shows a calm placeholder.
export function PhotoThumb({ url, removing, onOpen, onRemove, canRemove }: PhotoThumbProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-muted">
      {failed ? (
        <div className="grid size-full place-items-center text-muted-foreground">
          <ImageOff aria-hidden className="size-5" />
          <span className="sr-only">Photo could not be loaded</span>
        </div>
      ) : (
        <button type="button" aria-label="View photo larger" onClick={onOpen} className="absolute inset-0 cursor-zoom-in focus-visible:ring-2 focus-visible:ring-ring">
          {/* eslint-disable-next-line @next/next/no-img-element -- photos come from the storage address, not from Next's image optimiser */}
          <img src={url} alt="Station photo" className="size-full object-cover transition-transform duration-200 group-hover:scale-105" onError={() => setFailed(true)} />
        </button>
      )}
      {canRemove ? (
        <button
          type="button"
          aria-label="Remove photo"
          disabled={removing}
          onClick={onRemove}
          className="absolute top-1 right-1 z-10 inline-flex size-6 items-center justify-center rounded-md bg-background/80 text-foreground hover:bg-background disabled:cursor-not-allowed disabled:opacity-60"
        >
          <X aria-hidden className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}
