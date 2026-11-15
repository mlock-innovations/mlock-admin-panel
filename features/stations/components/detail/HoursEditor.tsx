'use client';

import { Input } from '@/components/ui/input';
import { DAYS } from '../../lib/station-hours';
import type { DayHours, OperatingHours } from '../../types/station-record.types';

interface HoursEditorProps {
  hours: OperatingHours;
  onChange: (day: keyof OperatingHours, field: keyof DayHours, value: string | boolean) => void;
}

// Opening and closing time for each day, with a Closed box.
export function HoursEditor({ hours, onChange }: HoursEditorProps) {
  return (
    <div className="space-y-2">
      {DAYS.map(([key, label]) => {
        const day = hours[key];
        return (
          <div key={key} className="grid grid-cols-[88px_1fr_1fr_auto] items-center gap-2">
            <span className="text-sm text-foreground">{label}</span>
            <Input type="time" aria-label={`${label} opens`} value={day.open} disabled={day.closed} onChange={(event) => onChange(key, 'open', event.target.value)} />
            <Input type="time" aria-label={`${label} closes`} value={day.close} disabled={day.closed} onChange={(event) => onChange(key, 'close', event.target.value)} />
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
              <input type="checkbox" className="size-4 accent-primary" checked={day.closed} onChange={(event) => onChange(key, 'closed', event.target.checked)} />
              Closed
            </label>
          </div>
        );
      })}
    </div>
  );
}
