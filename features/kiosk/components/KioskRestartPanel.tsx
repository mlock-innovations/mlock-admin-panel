'use client';

import { useState } from 'react';
import { RotateCw } from 'lucide-react';
import SectionCard from '@/components/shared/SectionCard';
import ToneTag from '@/components/shared/ToneTag';
import type { Tone } from '@/components/shared/tone';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useCan } from '@/lib/use-can';
import { requestKioskRestart } from '../api/kiosk.api';
import { useKioskDevices, type KioskDevicesState } from '../hooks/useKioskDevices';
import { lastSeenText, listedKiosks, restartBadge, restartNoticeVisible, restartSummaryLine, versionText, type RestartBadgeTone } from '../lib/kiosk-restart-status';

const REQUESTED_NOTICE = 'Restart requested. Each kiosk restarts by itself within about a minute once nobody is using it. A kiosk that is in use waits until it is idle.';

const TAG_TONE: Record<RestartBadgeTone, Tone> = { success: 'success', warning: 'warning', muted: 'neutral' };

/** Which kiosks have restarted since the last request. It refreshes by itself while the Kiosk page is open. */
function RestartStatus({ state, onRetry }: { state: KioskDevicesState; onRetry: () => void }) {
  if (state.phase === 'loading') {
    return <p className="text-xs text-muted-foreground">Checking which kiosks have restarted…</p>;
  }
  if (state.phase === 'no-access') {
    return <p className="text-xs text-muted-foreground">You do not have access to the kiosk list, so the restart status is hidden.</p>;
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

  const kiosks = listedKiosks(state.devices);
  return (
    <div>
      <p role="status" className="text-sm font-medium text-foreground">
        {restartSummaryLine(state.summary, state.restartNumber)}
      </p>
      {kiosks.length > 0 ? (
        <ul className="mt-2 divide-y divide-border">
          {kiosks.map((kiosk) => {
            const badge = kiosk.restartState === null ? null : restartBadge(kiosk.restartState, state.restartNumber);
            return (
              <li key={kiosk.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm text-foreground">{kiosk.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {kiosk.stationName} · {versionText(kiosk.appVersion)} · {lastSeenText(kiosk.lastSeenAt, state.receivedAt)}
                  </p>
                </div>
                {badge !== null ? <ToneTag tone={TAG_TONE[badge.tone]}>{badge.label}</ToneTag> : null}
              </li>
            );
          })}
        </ul>
      ) : null}
      {state.refreshProblem !== '' ? <p className="mt-2 text-xs text-muted-foreground">Could not refresh just now. This is the last list received.</p> : null}
    </div>
  );
}

/** Asks every kiosk to reload itself. The kiosks do it only while they show the idle screen, so nobody is cut off in the middle of a visit. */
export function KioskRestartPanel() {
  const canChange = useCan('app-content.change');
  const { state, refresh } = useKioskDevices();
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  // When the admin last asked for a restart (milliseconds), or null. The message under the button is worked out from it.
  const [requestedAt, setRequestedAt] = useState<number | null>(null);
  const [problem, setProblem] = useState('');
  const showNotice = restartNoticeVisible(requestedAt, state.phase === 'ready' ? { receivedAt: state.receivedAt, summary: state.summary } : null);

  async function handleRestart() {
    setSending(true);
    setRequestedAt(null);
    setProblem('');
    try {
      await requestKioskRestart();
      setRequestedAt(Date.now());
      refresh();
    } catch (error) {
      setProblem(error instanceof Error && error.message !== '' ? error.message : 'Could not ask the kiosks to restart. Try again.');
    } finally {
      setConfirming(false);
      setSending(false);
    }
  }

  return (
    <SectionCard title="Restart kiosks">
      <p className="mb-3 text-xs text-muted-foreground">
        Makes every kiosk screen reload itself. A kiosk restarts only while it shows the idle screen, so nobody using it is ever interrupted.
      </p>
      {canChange ? (
        <Button type="button" variant="outline" size="sm" disabled={sending} onClick={() => setConfirming(true)}>
          <RotateCw aria-hidden="true" />
          Restart kiosks
        </Button>
      ) : (
        <p className="text-xs text-muted-foreground">You can see the kiosk settings but you cannot restart the kiosks.</p>
      )}
      {showNotice ? (
        <p role="status" className="mt-3 text-xs text-primary">
          {REQUESTED_NOTICE}
        </p>
      ) : null}
      {problem !== '' ? (
        <div role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-foreground">
          {problem}
        </div>
      ) : null}

      <div className="mt-4 border-t border-border pt-3">
        <RestartStatus state={state} onRetry={refresh} />
      </div>

      <Dialog open={confirming} onOpenChange={(open) => (sending ? undefined : setConfirming(open))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Restart all kiosk screens?</DialogTitle>
            <DialogDescription>
              Each kiosk restarts by itself once nobody is using it, so customers are never interrupted. A kiosk that is in use waits until it is idle, which can take a minute or longer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={sending} onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={sending} onClick={() => void handleRestart()}>
              {sending ? 'Asking the kiosks…' : 'Restart kiosks'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SectionCard>
  );
}
