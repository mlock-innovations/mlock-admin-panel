'use client';

import { useState } from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import SlideOver from '@/components/overlay/SlideOver';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Field } from '@/components/shared/Field';
import IconTile from '@/components/shared/IconTile';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatDate, formatRelativeTime } from '@/utils/formatters';
import { REASON_MAX, reasonProblem, statusLabel } from '../lib/emergency-list';
import type { EmergencyStationStatus } from '../types/emergency.types';
import { HoldToConfirm } from './HoldToConfirm';

const REASON_FIELD_ID = 'emergency-reason';

interface EmergencyActionPanelProps {
  station: EmergencyStationStatus;
  busy: boolean;
  error: string;
  onClose: () => void;
  onGoOffline: (stationId: string, reason: string) => Promise<boolean>;
  onRestore: (stationId: string) => Promise<boolean>;
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm text-foreground">{value}</dd>
    </div>
  );
}

export function EmergencyActionPanel({ station, busy, error, onClose, onGoOffline, onRestore }: EmergencyActionPanelProps) {
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const data = station.emergency_data;
  const problem = reasonProblem(reason);
  const shownProblem = touched && problem !== null ? problem : undefined;

  async function takeOffline() {
    if (problem !== null) {
      setTouched(true);
      return;
    }
    const done = await onGoOffline(station.station_id, reason.trim());
    if (done) onClose();
  }

  async function restore() {
    const done = await onRestore(station.station_id);
    if (done) onClose();
  }

  return (
    <SlideOver
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
      title={station.is_emergency ? `Restore ${station.station_name}` : `Take ${station.station_name} offline`}
      subtitle={station.station_city}
      leading={<IconTile icon={station.is_emergency ? ShieldCheck : AlertTriangle} tone={station.is_emergency ? 'success' : 'danger'} size={44} />}
      footer={
        <div className="flex w-full items-start justify-between gap-3">
          <Button type="button" variant="outline" className="h-10" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          {station.is_emergency ? (
            <HoldToConfirm className="w-60" tone="success" label="Hold to restore" holdingLabel="Restoring" disabled={busy} onConfirmed={() => void restore()} />
          ) : (
            <HoldToConfirm
              className="w-60"
              tone="danger"
              label="Hold to take offline"
              holdingLabel="Taking offline"
              disabled={busy || problem !== null}
              onConfirmed={() => void takeOffline()}
            />
          )}
        </div>
      }
    >
      <div className="space-y-5">
        {error ? <ErrorBanner message={error} /> : null}

        {station.is_emergency ? (
          <>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Restoring puts the station back to how it was and brings back only the lockers this emergency took offline. Lockers that were already in maintenance stay in maintenance.
            </p>
            <dl className="grid gap-4 sm:grid-cols-2">
              {data ? (
                <>
                  <Detail label="Taken offline by" value={data.triggered_by_name} />
                  <Detail label="Started" value={`${formatRelativeTime(data.triggered_at)} (${formatDate(data.triggered_at)})`} />
                  <Detail label="Reason" value={data.reason} />
                  <Detail label="Station returns to" value={statusLabel(data.previous_status)} />
                  {data.locker_ids ? <Detail label="Lockers taken offline" value={String(data.locker_ids.length)} /> : null}
                </>
              ) : (
                <Detail label="Details" value="No details were saved for this emergency." />
              )}
            </dl>
          </>
        ) : (
          <>
            <p className="text-sm leading-relaxed text-muted-foreground">
              This blocks new bookings at {station.station_name} and moves its available lockers to maintenance. Bookings already in progress keep working until they end.
            </p>
            <Field id={REASON_FIELD_ID} label="Why is this station going offline?" error={shownProblem} hint="Saved with the audit log entry.">
              <Input
                id={REASON_FIELD_ID}
                value={reason}
                maxLength={REASON_MAX}
                onChange={(event) => setReason(event.target.value)}
                onBlur={() => setTouched(true)}
                placeholder="e.g. Hardware failure, fire alarm, security incident"
                autoComplete="off"
                aria-invalid={shownProblem !== undefined}
                aria-describedby={shownProblem !== undefined ? `${REASON_FIELD_ID}-error` : undefined}
              />
            </Field>
          </>
        )}
      </div>
    </SlideOver>
  );
}
