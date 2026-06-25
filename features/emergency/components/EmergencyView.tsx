'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useEmergency } from '../hooks/useEmergency';
import PageHeader from '@/components/layout/PageHeader';
import { formatDate, formatRelativeTime } from '@/utils/formatters';
import { COLORS, KILL_SWITCH_HOLD_SECONDS } from '@/utils/constants';

// ─── Hold-to-confirm button ───────────────────────────────────────────────────

interface HoldButtonProps {
  label: string;
  holdLabel: string;
  onConfirmed: () => void;
  disabled: boolean;
  variant: 'danger' | 'restore';
}

function HoldButton({ label, holdLabel, onConfirmed, disabled, variant }: HoldButtonProps) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startRef = useRef<number>(0);

  const isDanger = variant === 'danger';
  const bg = isDanger ? '#3a0808' : '#0a2a0a';
  const border = isDanger ? '#5a1a1a' : '#1a4a1a';
  const color = isDanger ? COLORS.dangerText : COLORS.success;
  const progressColor = isDanger ? COLORS.danger : COLORS.success;

  const stopHolding = useCallback(() => {
    setHolding(false);
    setProgress(0);
    if (intervalRef.current) clearInterval(intervalRef.current);
  }, []);

  const startHolding = useCallback(() => {
    if (disabled) return;
    setHolding(true);
    startRef.current = Date.now();
    intervalRef.current = setInterval(() => {
      const elapsed = (Date.now() - startRef.current) / 1000;
      const pct = Math.min(100, (elapsed / KILL_SWITCH_HOLD_SECONDS) * 100);
      setProgress(pct);
      if (pct >= 100) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        setHolding(false);
        setProgress(0);
        onConfirmed();
      }
    }, 50);
  }, [disabled, onConfirmed]);

  useEffect(() => {
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  return (
    <div
      onMouseDown={startHolding}
      onMouseUp={stopHolding}
      onMouseLeave={stopHolding}
      onTouchStart={startHolding}
      onTouchEnd={stopHolding}
      style={{
        position: 'relative', padding: '12px 20px', borderRadius: '8px',
        background: bg, border: `1px solid ${border}`,
        color: disabled ? '#444' : color,
        fontSize: '13px', fontWeight: '600',
        cursor: disabled ? 'not-allowed' : 'pointer',
        userSelect: 'none', overflow: 'hidden',
        minWidth: '180px', textAlign: 'center',
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {holding && (
        <div style={{
          position: 'absolute', inset: 0,
          width: `${progress}%`, height: '100%',
          background: progressColor, opacity: 0.2,
          transition: 'none', borderRadius: '8px',
        }} />
      )}
      <span style={{ position: 'relative', zIndex: 1 }}>
        {holding
          ? `${holdLabel} (${Math.ceil(KILL_SWITCH_HOLD_SECONDS - (progress / 100) * KILL_SWITCH_HOLD_SECONDS)}s)`
          : label}
      </span>
    </div>
  );
}

// ─── Station Kill Switch Card ─────────────────────────────────────────────────

interface StationKillSwitchCardProps {
  station: EmergencyStationStatus;
  actionLoading: string | null;
  onGoOffline: (stationId: string, reason: string) => void;
  onRestore: (stationId: string) => void;
  onFocusInput: () => void;
  onBlurInput: () => void;
}

interface EmergencyStationStatus {
  station_id: string;
  station_name: string;
  station_city: string;
  current_status: string;
  is_emergency: boolean;
  emergency_data: {
    previous_status: string;
    triggered_at: string;
    triggered_by_name: string;
    reason: string;
  } | null;
}

function StationKillSwitchCard({
  station, actionLoading, onGoOffline, onRestore, onFocusInput, onBlurInput,
}: StationKillSwitchCardProps) {
  const [reason, setReason] = useState('');
  const isLoading = actionLoading === station.station_id;

  return (
    <div style={{
      background: station.is_emergency ? '#1a0808' : COLORS.card,
      border: `1px solid ${station.is_emergency ? '#5a1a1a' : COLORS.border}`,
      borderLeft: `4px solid ${station.is_emergency ? COLORS.danger : COLORS.border}`,
      borderRadius: '10px', padding: '20px 24px',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
            <div style={{
              width: '10px', height: '10px', borderRadius: '50%',
              background: station.is_emergency ? COLORS.danger : COLORS.success,
              boxShadow: station.is_emergency ? `0 0 8px ${COLORS.danger}` : `0 0 6px ${COLORS.success}`,
              flexShrink: 0,
            }} />
            <div style={{ fontSize: '16px', fontWeight: '700', color: COLORS.text }}>
              {station.station_name}
            </div>
          </div>
          <div style={{ fontSize: '12px', color: COLORS.textFaint, marginLeft: '20px' }}>
            {station.station_city} · Status: {station.current_status}
          </div>
        </div>
        <div style={{
          padding: '4px 12px', borderRadius: '20px', fontSize: '11px',
          fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em',
          background: station.is_emergency ? COLORS.dangerBg : '#0a2a0a',
          color: station.is_emergency ? COLORS.dangerText : COLORS.success,
          border: `1px solid ${station.is_emergency ? COLORS.dangerBorder : '#1a4a1a'}`,
        }}>
          {station.is_emergency ? '⚠ EMERGENCY OFFLINE' : 'ONLINE'}
        </div>
      </div>

      {station.is_emergency && station.emergency_data && (
        <div style={{
          background: '#0d0505', border: '1px solid #3a1a1a',
          borderRadius: '8px', padding: '14px 16px', marginBottom: '16px',
        }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            {([
              ['Triggered by', station.emergency_data.triggered_by_name],
              ['Triggered at', formatDate(station.emergency_data.triggered_at)],
              ['Duration', formatRelativeTime(station.emergency_data.triggered_at)],
              ['Reason', station.emergency_data.reason],
            ] as [string, string][]).map(([label, value]) => (
              <div key={label}>
                <div style={{ fontSize: '11px', color: COLORS.textFaint, marginBottom: '2px' }}>{label}</div>
                <div style={{ fontSize: '12px', color: '#ccc' }}>{value}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!station.is_emergency ? (
        <div>
          <div style={{ marginBottom: '10px' }}>
            <label style={{
              fontSize: '11px', color: COLORS.textFaint,
              textTransform: 'uppercase', letterSpacing: '0.05em',
              display: 'block', marginBottom: '6px',
            }}>
              Reason (required)
            </label>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              onFocus={onFocusInput}
              onBlur={onBlurInput}
              placeholder="e.g. Hardware failure, fire alarm, security incident…"
              style={{
                width: '100%', background: COLORS.bg,
                border: `1px solid ${COLORS.borderLight}`,
                borderRadius: '6px', color: COLORS.text,
                fontSize: '13px', padding: '8px 12px',
                outline: 'none', boxSizing: 'border-box',
              }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <HoldButton
              label="Hold to Take Offline"
              holdLabel="Taking Offline"
              onConfirmed={() => { if (reason.trim()) onGoOffline(station.station_id, reason.trim()); }}
              disabled={isLoading || !reason.trim()}
              variant="danger"
            />
            {!reason.trim() && (
              <div style={{ fontSize: '12px', color: COLORS.textFaint }}>Enter a reason first</div>
            )}
            {isLoading && (
              <div style={{ fontSize: '12px', color: COLORS.textFaint }}>Processing…</div>
            )}
          </div>
          <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '8px' }}>
            Hold the button for {KILL_SWITCH_HOLD_SECONDS} seconds to confirm.
            This immediately blocks all new bookings and sets all available lockers to maintenance.
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <HoldButton
            label="Hold to Restore Station"
            holdLabel="Restoring"
            onConfirmed={() => onRestore(station.station_id)}
            disabled={isLoading}
            variant="restore"
          />
          {isLoading && <div style={{ fontSize: '12px', color: COLORS.textFaint }}>Restoring…</div>}
        </div>
      )}
    </div>
  );
}

// ─── Emergency View ───────────────────────────────────────────────────────────

export function EmergencyView() {
  const {
    stations, loading, error,
    actionLoading, actionError, actionSuccess,
    hasActiveEmergency, goOffline, restore,
    pauseRefresh, resumeRefresh,
  } = useEmergency();

  return (
    <div style={{ padding: '32px', maxWidth: '900px' }}>
      <PageHeader
        title="Emergency Control"
        description="Take a station offline instantly. All new bookings blocked. All available lockers set to maintenance."
      />

      {hasActiveEmergency && (
        <div style={{
          background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`,
          borderRadius: '10px', padding: '16px 20px', marginBottom: '24px',
          display: 'flex', alignItems: 'center', gap: '12px',
        }}>
          <div style={{
            width: '12px', height: '12px', borderRadius: '50%',
            background: COLORS.danger, boxShadow: `0 0 10px ${COLORS.danger}`,
            flexShrink: 0,
          }} />
          <div>
            <div style={{ fontSize: '14px', fontWeight: '700', color: COLORS.dangerText }}>EMERGENCY ACTIVE</div>
            <div style={{ fontSize: '12px', color: '#aa5555', marginTop: '2px' }}>
              One or more stations are in emergency offline mode. Scroll down to restore.
            </div>
          </div>
        </div>
      )}

      {actionSuccess && (
        <div style={{
          background: '#0a1a0a', border: '1px solid #1a4a1a',
          borderRadius: '8px', padding: '12px 16px',
          fontSize: '13px', color: COLORS.success, marginBottom: '20px',
        }}>
          {actionSuccess}
        </div>
      )}

      {actionError && (
        <div style={{
          background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`,
          borderRadius: '8px', padding: '12px 16px',
          fontSize: '13px', color: COLORS.dangerText, marginBottom: '20px',
        }}>
          {actionError}
        </div>
      )}

      <div style={{
        background: '#141000', border: '1px solid #3a2800',
        borderRadius: '10px', padding: '16px 20px', marginBottom: '28px',
      }}>
        <div style={{ fontSize: '13px', fontWeight: '600', color: COLORS.warning, marginBottom: '6px' }}>
          ⚠ How the kill switch works
        </div>
        <div style={{ fontSize: '12px', color: '#8a7a50', lineHeight: '1.7' }}>
          Triggering emergency offline sets the station to maintenance mode and moves all available lockers to maintenance.
          Active bookings are NOT cancelled — users keep access until their booking expires.
          New bookings at this station are blocked immediately.
          To restore, hold the restore button. All maintenance lockers return to available.
        </div>
      </div>

      {error && (
        <div style={{
          background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`,
          color: COLORS.dangerText, borderRadius: '8px',
          padding: '12px 16px', fontSize: '13px', marginBottom: '20px',
        }}>
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ padding: '48px', textAlign: 'center', color: '#444', fontSize: '13px' }}>
          Loading station status…
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {stations.map((station) => (
            <StationKillSwitchCard
              key={station.station_id}
              station={station}
              actionLoading={actionLoading}
              onGoOffline={goOffline}
              onRestore={restore}
              onFocusInput={pauseRefresh}
              onBlurInput={resumeRefresh}
            />
          ))}
        </div>
      )}
    </div>
  );
}
