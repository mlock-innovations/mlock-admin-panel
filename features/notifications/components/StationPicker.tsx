'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { fetchStations } from '@/features/stations/api/stations.api';
import type { PickedStation } from '../lib/broadcast-form';
import { buildStationOptions, type StationOption } from '../lib/station-options';

type LoadStatus = 'loading' | 'ready' | 'failed';

const SELECT_CLASS =
  'h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30 [&>option]:bg-background [&>option]:text-foreground';

interface StationPickerProps {
  selected: PickedStation | null;
  onChange: (station: PickedStation | null) => void;
  invalid?: boolean;
}

export default function StationPicker({ selected, onChange, invalid }: StationPickerProps) {
  const [options, setOptions] = useState<StationOption[]>([]);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchStations()
      .then((list) => {
        if (cancelled) return;
        setOptions(buildStationOptions(list));
        setStatus('ready');
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setErrorMessage(error instanceof Error ? error.message : 'Could not load stations.');
        setStatus('failed');
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  function retry() {
    setStatus('loading');
    setAttempt((count) => count + 1);
  }

  function handleChange(id: string) {
    if (id === '') {
      onChange(null);
      return;
    }
    const option = options.find((candidate) => candidate.id === id);
    if (option) onChange(option);
  }

  return (
    <div className="space-y-1.5">
      <Label htmlFor="broadcast-station" className="text-xs text-muted-foreground">
        Station
      </Label>

      {status === 'failed' ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2">
          <p role="alert" className="text-sm text-destructive">
            {errorMessage}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={retry}>
            Try again
          </Button>
        </div>
      ) : status === 'ready' && options.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-3 py-3 text-sm text-muted-foreground">
          No stations found. Add a station first.
        </p>
      ) : (
        <select
          id="broadcast-station"
          className={SELECT_CLASS}
          value={selected?.id ?? ''}
          disabled={status === 'loading'}
          onChange={(event) => handleChange(event.target.value)}
          aria-invalid={invalid ? true : undefined}
        >
          <option value="">{status === 'loading' ? 'Loading stations…' : 'Choose a station'}</option>
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
