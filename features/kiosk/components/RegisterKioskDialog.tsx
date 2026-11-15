'use client';

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import CopyableValue from '@/components/shared/CopyableValue';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { TONE_TEXT } from '@/components/shared/tone';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { fetchStations } from '@/features/stations/api/stations.api';
import type { Station } from '@/features/stations/types/station.types';
import { registerKioskDevice, type RegisteredKiosk } from '../api/kiosk.api';
import { validateKioskName } from '../lib/kiosk-devices-form';

interface RegisterKioskDialogProps {
  onClose: () => void;
  /** Called as soon as the server has the new screen, so the list can refresh while the credential is still on show. */
  onRegistered: () => void;
}

type StationsState =
  | { kind: 'loading' }
  | { kind: 'failed'; message: string }
  | { kind: 'ready'; stations: Station[] };

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message !== '' ? error.message : fallback;
}

function Field({ id, label, error, children }: { id: string; label: string; error: string | undefined; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs" style={{ color: TONE_TEXT.danger }}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

// Registers a kiosk screen in two steps. Mount it only while it should be open.
// Step 1 asks for the station and a name. Step 2 shows the new screen's credential once; the server can never show it again,
// so on that step the window cannot be closed by the corner button, by clicking outside it or by pressing Esc. Only Done closes it.
export function RegisterKioskDialog({ onClose, onRegistered }: RegisterKioskDialogProps) {
  const [stationsState, setStationsState] = useState<StationsState>({ kind: 'loading' });
  const [stationId, setStationId] = useState('');
  const [name, setName] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [registered, setRegistered] = useState<RegisteredKiosk | null>(null);
  const inFlight = useRef(false);
  const baseId = useId();
  const stationFieldId = `${baseId}-station`;
  const nameFieldId = `${baseId}-name`;

  useEffect(() => {
    let cancelled = false;
    fetchStations()
      .then((stations) => {
        if (!cancelled) setStationsState({ kind: 'ready', stations });
      })
      .catch((caught: unknown) => {
        if (!cancelled) setStationsState({ kind: 'failed', message: messageOf(caught, 'Could not load the stations.') });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const nameCheck = validateKioskName(name);
  const nameProblem = attempted && !nameCheck.ok ? nameCheck.problem : undefined;
  const stationProblem = attempted && stationId === '' ? 'Choose a station.' : undefined;

  function handleOpenChange(next: boolean) {
    if (next) return;
    // Never close while the request is running, and never close the credential step except with the Done button.
    if (submitting || registered !== null) return;
    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // A second submit while one is running must never register a second screen.
    if (inFlight.current) return;
    setAttempted(true);
    if (!nameCheck.ok || stationId === '') return;
    inFlight.current = true;
    setSubmitting(true);
    setError('');
    try {
      const result = await registerKioskDevice(stationId, nameCheck.value);
      setRegistered(result);
      onRegistered();
    } catch (caught) {
      setError(messageOf(caught, 'Could not register the screen. Please try again.'));
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  if (registered !== null) {
    return (
      <Dialog open onOpenChange={handleOpenChange}>
        <DialogContent
          className="sm:max-w-lg"
          showCloseButton={false}
          onInteractOutside={(event) => event.preventDefault()}
          onEscapeKeyDown={(event) => event.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>Screen registered</DialogTitle>
            <DialogDescription>
              Copy the credential for &ldquo;{registered.name}&rdquo; now. It is shown only once and cannot be recovered. If you lose it,
              revoke this screen and register a new one.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border border-border bg-muted/50 p-3">
            <CopyableValue value={registered.credential} label="screen credential" />
          </div>
          <p className="text-xs text-muted-foreground">
            You will paste the whole credential, including the word Kiosk, when you set up this station&apos;s Raspberry Pi.
          </p>
          <DialogFooter>
            <Button type="button" onClick={onClose}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  const stations = stationsState.kind === 'ready' ? stationsState.stations : [];
  const canSubmit = stationsState.kind === 'ready' && stations.length > 0 && !submitting;

  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Register a screen</DialogTitle>
            <DialogDescription>Choose the station where this screen is installed and give it a name you will recognise.</DialogDescription>
          </DialogHeader>

          {error ? <ErrorBanner message={error} /> : null}
          {stationsState.kind === 'failed' ? <ErrorBanner message={`${stationsState.message} Close this window and try again.`} /> : null}

          <Field id={stationFieldId} label="Station" error={stationProblem}>
            <Select value={stationId} onValueChange={setStationId} disabled={submitting || stationsState.kind !== 'ready'}>
              <SelectTrigger id={stationFieldId} className="w-full" aria-invalid={Boolean(stationProblem)}>
                <SelectValue placeholder={stationsState.kind === 'loading' ? 'Loading stations\u2026' : 'Choose a station'} />
              </SelectTrigger>
              <SelectContent>
                {stations.map((station) => (
                  <SelectItem key={station.id} value={station.id}>
                    {station.name} ({station.city})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {stationsState.kind === 'ready' && stations.length === 0 ? (
              <p className="text-xs text-muted-foreground">There are no stations yet. Create a station first.</p>
            ) : null}
          </Field>

          <Field id={nameFieldId} label="Screen name" error={nameProblem}>
            <Input
              id={nameFieldId}
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="off"
              disabled={submitting}
              aria-invalid={Boolean(nameProblem)}
            />
            <p className="text-xs text-muted-foreground">For example &ldquo;Front gate screen&rdquo;. 2 to 100 characters.</p>
          </Field>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={submitting} onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!canSubmit}>
              {submitting ? 'Registering\u2026' : 'Register screen'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
