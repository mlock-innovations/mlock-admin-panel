'use client';

import type { CityOption } from '../lib/stations-map';
import { ALL_CITIES } from '../lib/stations-map';

interface CitySelectProps {
  options: CityOption[];
  value: string;
  total: number;
  onChange: (cityKey: string) => void;
}

export function CitySelect({ options, value, total, onChange }: CitySelectProps) {
  return (
    <select
      aria-label="City"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-9 rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <option value={ALL_CITIES}>All cities ({total})</option>
      {options.map((option) => (
        <option key={option.key} value={option.key}>
          {option.label} ({option.count})
        </option>
      ))}
    </select>
  );
}
