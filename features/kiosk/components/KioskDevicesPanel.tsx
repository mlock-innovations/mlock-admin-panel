'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import SectionCard from '@/components/shared/SectionCard';
import ToneTag from '@/components/shared/ToneTag';
import { Button } from '@/components/ui/button';
import { useCan } from '@/lib/use-can';
import { useKioskDevices, type KioskDevicesState } from '../hooks/useKioskDevices';
import { deviceStatusLabel, orderedDevices } from '../lib/kiosk-devices-list';
import { lastSeenText, versionText } from '../lib/kiosk-restart-status';
import { RegisterKioskDialog } from './RegisterKioskDialog';
import { RevokeKioskDialog } from './RevokeKioskDialog';

interface RevokeTarget {
  id: string;
  name: string;
  stationName: string;
}

function ScreensList({
  state,
  canManage,
  onRetry,
  onRevoke,
}: {
  state: KioskDevicesState;
  canManage: boolean;
  onRetry: () => void;
  onRevoke: (target: RevokeTarget) => void;
}) {
  if (state.phase === 'loading') {
    return <p className="text-xs text-muted-foreground">Loading the screens…</p>;
  }
  if (state.phase === 'no-access') {
    return <p className="text-xs text-muted-foreground">You do not have access to the kiosk list, so the screens are hidden.</p>;
  }
  if (state.phase === 'failed') {
    return (
      <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-foreground">
        <span>{state.message}</span>
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }

  const screens = orderedDevices(state.devices);
  if (screens.length === 0) {
    return <p className="text-xs text-muted-foreground">No screens are registered yet. Register one when you set up a station.</p>;
  }
  return (
    <div>
      <ul className="divide-y divide-border">
        {screens.map((screen) => (
          <li key={screen.id} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm text-foreground">{screen.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {screen.stationName} · {versionText(screen.appVersion)} · {lastSeenText(screen.lastSeenAt, state.receivedAt)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <ToneTag tone={screen.status === 'active' ? 'success' : 'neutral'}>{deviceStatusLabel(screen.status)}</ToneTag>
              {canManage && screen.status === 'active' ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onRevoke({ id: screen.id, name: screen.name, stationName: screen.stationName })}
                >
                  Revoke
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      {state.refreshProblem !== '' ? <p className="mt-2 text-xs text-muted-foreground">Could not refresh just now. This is the last list received.</p> : null}
    </div>
  );
}

/** Lists every kiosk screen and lets an admin register a new one or revoke a lost one. */
export function KioskDevicesPanel() {
  const canManage = useCan('kiosk-devices.manage');
  const { state, refresh } = useKioskDevices();
  const [registering, setRegistering] = useState(false);
  const [revoking, setRevoking] = useState<RevokeTarget | null>(null);

  return (
    <SectionCard
      title="Station screens"
      action={
        canManage ? (
          <Button type="button" variant="outline" size="sm" onClick={() => setRegistering(true)}>
            <Plus aria-hidden="true" />
            Register screen
          </Button>
        ) : null
      }
    >
      <p className="mb-3 text-xs text-muted-foreground">
        Every kiosk screen registered at a station. Register a new screen when you set up a station. Revoke one if it is lost, stolen or retired.
      </p>
      <ScreensList state={state} canManage={canManage} onRetry={refresh} onRevoke={setRevoking} />

      {registering ? <RegisterKioskDialog onClose={() => setRegistering(false)} onRegistered={refresh} /> : null}
      {revoking !== null ? <RevokeKioskDialog device={revoking} onClose={() => setRevoking(null)} onRevoked={refresh} /> : null}
    </SectionCard>
  );
}
