'use client';

import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { COLORS } from '@/utils/constants';
import { useSimulator } from '../hooks/useSimulator';
import type { DoorAction, SimulatorState } from '../types/simulator.types';
import { useCan } from '@/lib/use-can';

const STATE_LABEL: Record<SimulatorState, string> = { locked: 'Locked', open: 'Door open' };
const STATE_COLOR: Record<SimulatorState, string> = { locked: COLORS.textMuted, open: COLORS.warning };
const STATE_HELP: Record<SimulatorState, string> = {
  locked: 'Door shut and latched. It opens when the app sends an unlock (Open Door or Checkout).',
  open: 'The door is open. Press Close Door when the person pushes it shut.',
};

function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function SimulatorView() {
  const { data, loading, error: loadError, act } = useSimulator();
  const canUse = useCan('simulator.use');
  const [stationId, setStationId] = useState('');
  const [lockerId, setLockerId] = useState('');
  const [busy, setBusy] = useState<DoorAction | null>(null);
  const [actionError, setActionError] = useState('');
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const lockers = useMemo(() => data?.lockers ?? [], [data]);

  const stations = useMemo(() => {
    const byId = new Map<string, { id: string; name: string; bookings: number }>();
    for (const locker of lockers) {
      const entry = byId.get(locker.stationId) ?? { id: locker.stationId, name: locker.stationName, bookings: 0 };
      if (locker.booking) entry.bookings += 1;
      byId.set(locker.stationId, entry);
    }
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [lockers]);

  // Start on the station that has a live booking, otherwise the first station.
  useEffect(() => {
    if (lockers.length === 0) return;
    if (stationId && lockers.some((l) => l.stationId === stationId)) return;
    const first = lockers.find((l) => l.booking) ?? lockers[0];
    if (first) setStationId(first.stationId);
  }, [lockers, stationId]);

  const stationLockers = useMemo(() => lockers.filter((l) => l.stationId === stationId), [lockers, stationId]);

  useEffect(() => {
    if (stationLockers.length === 0) return;
    if (lockerId && stationLockers.some((l) => l.id === lockerId)) return;
    const first = stationLockers.find((l) => l.booking) ?? stationLockers[0];
    if (first) setLockerId(first.id);
  }, [stationLockers, lockerId]);

  const selected = stationLockers.find((l) => l.id === lockerId) ?? null;

  async function press(action: DoorAction) {
    if (!canUse) return;
    if (!selected) return;
    setBusy(action);
    setActionError('');
    try {
      await act(selected.id, action);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'The action failed');
    } finally {
      setBusy(null);
    }
  }

  const selectStyle = { width: '100%', background: COLORS.bg, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: COLORS.text, fontSize: '13px', padding: '9px 10px', outline: 'none' } as const;
  const labelStyle = { fontSize: '11px', color: COLORS.textFaint, display: 'block', marginBottom: '5px', textTransform: 'uppercase' as const, letterSpacing: '0.05em' };
  const bannerStyle = (bg: string, border: string, color: string) => ({ background: bg, border: `1px solid ${border}`, color, borderRadius: '8px', padding: '10px 14px', fontSize: '13px', marginBottom: '16px' });

  if (loading) {
    return <div style={{ color: COLORS.textMuted, fontSize: '13px', padding: '32px' }}>Loading simulator...</div>;
  }

  const canClose = selected?.state === 'open' && busy === null;
  const buttonStyle = (enabled: boolean, color: string) => ({
    flex: 1, padding: '14px 16px', borderRadius: '8px', border: 'none', fontSize: '14px', fontWeight: 600,
    background: color, color: '#ffffff', cursor: enabled ? 'pointer' : 'not-allowed', opacity: enabled ? 1 : 0.35,
  });

  return (
    <div style={{ padding: '32px', maxWidth: '760px' }}>
      <h1 style={{ fontSize: '24px', fontWeight: 700, color: COLORS.text, margin: 0 }}>Locker Simulator</h1>
      <p style={{ fontSize: '13px', color: COLORS.textMuted, margin: '6px 0 20px', lineHeight: 1.6 }}>
        Development only. The app opens the door, as the real latch would. Your job is to play the person: take your
        things, then push the door shut with Close Door. The backend, the app and every timer react exactly as they
        would with real hardware. If you never press Close Door, the door stays open, like a person who walked away.
      </p>

      {loadError && <div style={bannerStyle(COLORS.dangerBg, COLORS.dangerBorder, COLORS.dangerText)}>{loadError}</div>}
      {data && !data.virtualLockerRunning && (
        <div style={bannerStyle(COLORS.dangerBg, COLORS.dangerBorder, COLORS.dangerText)}>
          The virtual locker is not running. Set DEV_VIRTUAL_LOCKER=true in the backend .env and restart the backend.
        </div>
      )}

      <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, marginBottom: '16px' }}>
        <CardContent style={{ padding: '20px 24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={labelStyle}>Station</label>
              <select
                style={selectStyle}
                value={stationId}
                onChange={(e) => { setStationId(e.target.value); setLockerId(''); setActionError(''); }}
              >
                {stations.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}{s.bookings > 0 ? ` (${s.bookings} live booking${s.bookings > 1 ? 's' : ''})` : ''}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Locker</label>
              <select
                style={selectStyle}
                value={lockerId}
                onChange={(e) => { setLockerId(e.target.value); setActionError(''); }}
              >
                {stationLockers.map((l) => (
                  <option key={l.id} value={l.id}>{l.lockerNumber} · {l.size} · {STATE_LABEL[l.state]}{l.booking ? ' · booking' : ''}</option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {!selected ? (
        <div style={{ color: COLORS.textMuted, fontSize: '13px' }}>No lockers found.</div>
      ) : (
        <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
          <CardContent style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: STATE_COLOR[selected.state], display: 'inline-block' }} />
              <span style={{ fontSize: '22px', fontWeight: 700, color: STATE_COLOR[selected.state] }}>{STATE_LABEL[selected.state]}</span>
              <span style={{ fontSize: '13px', color: COLORS.textMuted }}>Locker {selected.lockerNumber}</span>
            </div>
            <div style={{ fontSize: '13px', color: COLORS.textMuted, lineHeight: 1.6, marginBottom: '20px' }}>{STATE_HELP[selected.state]}</div>

            {actionError && <div style={bannerStyle(COLORS.dangerBg, COLORS.dangerBorder, COLORS.dangerText)}>{actionError}</div>}

            <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
              <button style={buttonStyle(canClose, COLORS.success)} disabled={!canClose || !canUse} onClick={() => void press('close-door')}>
                {busy === 'close-door' ? 'Closing...' : 'Close Door'}
              </button>
              {!canUse && <span style={{ fontSize: '13px', color: COLORS.textMuted, alignSelf: 'center' }}>Your role can view the simulator but not use it.</span>}
            </div>

            <div style={{ borderTop: `1px solid ${COLORS.border}`, paddingTop: '14px', fontSize: '13px', color: COLORS.textMuted, lineHeight: 1.7 }}>
              {selected.booking ? (
                <>
                  <div>Booking <span style={{ color: COLORS.text }}>{selected.booking.id.slice(0, 8)}</span> · {selected.booking.status}</div>
                  {selected.booking.checkoutRequestedAt ? (
                    <div>
                      Checkout requested{' '}
                      <span style={{ color: COLORS.warning, fontWeight: 600 }}>{formatElapsed(now - Date.parse(selected.booking.checkoutRequestedAt))}</span>{' '}
                      ago. Waiting for the door to close.
                    </div>
                  ) : (
                    <div>No checkout requested yet.</div>
                  )}
                </>
              ) : (
                <div>No live booking on this locker.</div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
