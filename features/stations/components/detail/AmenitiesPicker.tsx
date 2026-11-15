'use client';

import { Check } from 'lucide-react';
import type { AmenityType } from '../../types/station-record.types';

interface AmenitiesPickerProps {
  types: AmenityType[];
  loading: boolean;
  selected: Set<string>;
  onToggle: (code: string) => void;
}

// Tap an amenity to switch it on or off.
export function AmenitiesPicker({ types, loading, selected, onToggle }: AmenitiesPickerProps) {
  if (loading) return <p className="text-sm text-muted-foreground">Loading{'\u2026'}</p>;
  if (types.length === 0) return <p className="text-sm text-muted-foreground">No amenities are available to choose from.</p>;

  return (
    <div className="flex flex-wrap gap-2">
      {types.map((type) => {
        const on = selected.has(type.code);
        return (
          <button
            key={type.code}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(type.code)}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-sm text-muted-foreground transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
          >
            {on ? <Check aria-hidden className="size-3.5" /> : null}
            {type.display_name}
          </button>
        );
      })}
    </div>
  );
}
