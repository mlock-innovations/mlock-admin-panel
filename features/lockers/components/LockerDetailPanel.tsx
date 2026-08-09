'use client';

import { useState } from 'react';
import { useLockerDetail } from '../hooks/useLockerDetail';
import { STATUS_COLORS } from './LockerCard';
import StatusBadge from '@/components/shared/StatusBadge';
import { formatDate, formatRupees } from '@/utils/formatters';
import { COLORS } from '@/utils/constants';
import type { LockerEditPayload } from '../api/lockers.api';
import type { LockerWithStation } from '../types/locker.types';

const STATUS_BADGE_MAP: Record<string, 'active' | 'inactive' | 'warning' | 'critical' | 'pending'> = {
  available: 'active', occupied: 'pending', maintenance: 'warning',
  reserved: 'pending', offline: 'inactive',
};

const CMD_STATUS_COLORS: Record<string, string> = {
  pending: '#ff9f0a', sent: '#0071e3', acknowledged: '#0071e3',
  executed: '#30d158', failed: '#ff6b6b', timeout: '#ff6b6b',
};

const LOCKER_SIZE_OPTIONS = [
  { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', label: 'Small' },
  { id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', label: 'Medium' },
  { id: 'cccccccc-cccc-cccc-cccc-cccccccccccc', label: 'Large' },
];

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 10px',
  fontSize: '13px',
  background: '#0a0a0a',
  border: `1px solid ${COLORS.border}`,
  borderRadius: '6px',
  color: COLORS.text,
  outline: 'none',
  marginTop: '4px',
};

const fieldLabelStyle: React.CSSProperties = {
  fontSize: '11px',
  color: COLORS.textFaint,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
};

function formFromLocker(locker: LockerWithStation): LockerEditPayload {
  return {
    locker_number: locker.locker_number,
    physical_position: locker.physical_position ?? '',
    size_id: locker.size_id ?? '',
  };
}

interface LockerDetailPanelProps {
  lockerId: string;
  onClose: () => void;
  onStatusChanged: () => void;
}

export function LockerDetailPanel({ lockerId, onClose, onStatusChanged }: LockerDetailPanelProps) {
  const {
    detail, loading, error,
    statusLoading, statusError, changeStatus,
    editLoading, editError, editDetails,
    deleteLoading, deleteError, removeLocker,
  } = useLockerDetail(lockerId);
  const locker = detail?.locker;
  const colors = STATUS_COLORS[locker?.status ?? 'offline'] ?? STATUS_COLORS.offline;
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<LockerEditPayload>({});
  const [deleteConfirming, setDeleteConfirming] = useState(false);

  async function handleStatusChange(newStatus: string) {
    const success = await changeStatus(newStatus);
    if (success) onStatusChanged();
  }

  function handleStartEdit() {
    if (locker) setEditForm(formFromLocker(locker));
    setIsEditing(true);
  }

  async function handleSaveEdit() {
    const success = await editDetails(editForm);
    if (success) {
      setIsEditing(false);
      onStatusChanged();
    }
  }

  async function handleConfirmDelete() {
    const success = await removeLocker();
    if (success) {
      onStatusChanged();
      onClose();
    }
  }

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 58, backdropFilter: 'blur(2px)' }} />
      <div style={{ position: 'fixed', top: 0, right: 0, bottom: 0, width: '480px', background: '#111', borderLeft: `1px solid ${COLORS.border}`, zIndex: 60, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, background: '#111', zIndex: 1 }}>
          <div>
            <div style={{ fontSize: '13px', color: COLORS.textFaint, marginBottom: '4px' }}>Locker Detail</div>
            <div style={{ fontSize: '20px', fontWeight: '700', color: colors.text }}>{locker?.locker_number ?? '—'}</div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            {locker && !isEditing && (
              <button onClick={handleStartEdit} style={{ background: 'none', border: `1px solid ${COLORS.border}`, color: '#0071e3', borderRadius: '6px', padding: '6px 12px', cursor: 'pointer', fontSize: '13px' }}>Edit</button>
            )}
            <button onClick={onClose} style={{ background: 'none', border: `1px solid ${COLORS.border}`, color: COLORS.textMuted, borderRadius: '6px', padding: '6px 12px', cursor: 'pointer', fontSize: '13px' }}>Close</button>
          </div>
        </div>

        <div style={{ padding: '24px', flex: 1 }}>
          {loading && <div style={{ color: COLORS.textFaint, fontSize: '13px', paddingTop: '32px', textAlign: 'center' }}>Loading…</div>}
          {error && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px' }}>{error}</div>}

          {detail && locker && !isEditing && (
            <>
              <div style={{ background: colors.bg, border: `1px solid ${colors.border}`, borderRadius: '8px', padding: '16px', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <StatusBadge status={STATUS_BADGE_MAP[locker.status] ?? 'inactive'} label={locker.status} />
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '11px', color: COLORS.textFaint }}>Door</div>
                  <div style={{ fontSize: '13px', color: locker.door_status === 'closed' ? '#30d158' : '#ff6b6b', fontWeight: '500', marginTop: '2px' }}>{locker.door_status ?? '—'}</div>
                </div>
              </div>

              {([
                ['Station', locker.station_name],
                ['Size', locker.size_name ?? '—'],
                ['Dimensions', locker.width_cm ? `${locker.width_cm}×${locker.height_cm}×${locker.depth_cm} cm` : '—'],
                ['Position', locker.physical_position ?? '—'],
                ['ESP32 Unit', locker.esp32_unit_id ?? '—'],
                ['Last Ping', locker.last_ping_at ? formatDate(locker.last_ping_at) : 'Never'],
              ] as [string, string][]).map(([label, value]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #1a1a1a' }}>
                  <span style={{ fontSize: '12px', color: COLORS.textFaint }}>{label}</span>
                  <span style={{ fontSize: '13px', color: '#ccc', textAlign: 'right', maxWidth: '280px' }}>{value}</span>
                </div>
              ))}

              {detail.activeBooking && (
                <div style={{ marginTop: '20px' }}>
                  <div style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>Active Booking</div>
                  <div style={{ background: '#0a1a2a', border: '1px solid #0a2a4a', borderRadius: '8px', padding: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <div style={{ fontSize: '13px', fontWeight: '500', color: COLORS.text }}>{detail.activeBooking.user_name}</div>
                      <div style={{ fontSize: '13px', color: '#0071e3', fontWeight: '500' }}>{formatRupees(detail.activeBooking.final_amount_paise)}</div>
                    </div>
                    <div style={{ fontSize: '11px', color: COLORS.textFaint }}>{detail.activeBooking.user_phone}</div>
                    <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '4px' }}>
                      {formatDate(detail.activeBooking.scheduled_start)} → {formatDate(detail.activeBooking.scheduled_end)}
                    </div>
                  </div>
                </div>
              )}

              {detail.recentCommands.length > 0 && (
                <div style={{ marginTop: '20px' }}>
                  <div style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>Recent Commands</div>
                  {detail.recentCommands.slice(0, 5).map((cmd) => (
                    <div key={cmd.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '8px 0', borderBottom: '1px solid #1a1a1a' }}>
                      <div>
                        <div style={{ fontSize: '12px', color: '#ccc' }}>{cmd.command_type.replace(/_/g, ' ')}</div>
                        <div style={{ fontSize: '11px', color: '#444', marginTop: '2px' }}>{formatDate(cmd.created_at)} · {cmd.initiated_by}</div>
                        {cmd.failure_reason && <div style={{ fontSize: '11px', color: COLORS.dangerText, marginTop: '2px' }}>{cmd.failure_reason}</div>}
                      </div>
                      <span style={{ fontSize: '11px', fontWeight: '500', color: CMD_STATUS_COLORS[cmd.status] ?? '#666' }}>{cmd.status}</span>
                    </div>
                  ))}
                </div>
              )}

              {detail.recentAlerts.length > 0 && (
                <div style={{ marginTop: '20px' }}>
                  <div style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>Recent Alerts</div>
                  {detail.recentAlerts.slice(0, 5).map((alert) => (
                    <div key={alert.id} style={{ background: alert.severity === 'critical' ? '#1a0808' : '#1a1a0a', border: `1px solid ${alert.severity === 'critical' ? '#3a1a1a' : '#2a2a0a'}`, borderRadius: '6px', padding: '10px 12px', marginBottom: '6px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <span style={{ fontSize: '12px', color: alert.severity === 'critical' ? '#ff6b6b' : '#ff9f0a', fontWeight: '500' }}>{alert.alert_type.replace(/_/g, ' ')}</span>
                        <span style={{ fontSize: '11px', color: alert.is_acknowledged ? '#30d158' : '#666' }}>{alert.is_acknowledged ? 'acknowledged' : 'open'}</span>
                      </div>
                      <div style={{ fontSize: '11px', color: '#666' }}>{alert.message}</div>
                      <div style={{ fontSize: '11px', color: '#444', marginTop: '4px' }}>{formatDate(alert.created_at)}</div>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ marginTop: '28px', paddingTop: '20px', borderTop: '1px solid #1a1a1a' }}>
                <div style={{ fontSize: '12px', color: COLORS.textFaint, marginBottom: '10px' }}>Change Status</div>
                {statusError && <div style={{ fontSize: '12px', color: COLORS.dangerText, marginBottom: '8px' }}>{statusError}</div>}
                <div style={{ display: 'flex', gap: '8px' }}>
                  {['available', 'maintenance', 'offline'].filter((s) => s !== locker.status).map((s) => (
                    <button key={s} onClick={() => void handleStatusChange(s)} disabled={statusLoading}
                      style={{ padding: '7px 14px', borderRadius: '6px', fontSize: '12px', background: '#1a1a1a', border: `1px solid ${COLORS.border}`, color: statusLoading ? '#444' : '#aaa', cursor: statusLoading ? 'not-allowed' : 'pointer', textTransform: 'capitalize' }}>
                      {statusLoading ? '…' : `Set ${s}`}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: `1px solid ${COLORS.dangerBorder}` }}>
                <div style={{ fontSize: '12px', color: COLORS.dangerText, marginBottom: '10px' }}>Danger Zone</div>
                {deleteError && <div style={{ fontSize: '12px', color: COLORS.dangerText, marginBottom: '8px' }}>{deleteError}</div>}
                {!deleteConfirming ? (
                  <button onClick={() => setDeleteConfirming(true)}
                    style={{ padding: '7px 14px', borderRadius: '6px', fontSize: '12px', background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, cursor: 'pointer' }}>
                    Delete Locker
                  </button>
                ) : (
                  <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, borderRadius: '8px', padding: '14px' }}>
                    <div style={{ fontSize: '13px', color: COLORS.dangerText, marginBottom: '10px' }}>
                      This will delete locker {locker.locker_number}. This cannot be undone from the UI. Are you sure?
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => void handleConfirmDelete()} disabled={deleteLoading}
                        style={{ padding: '7px 14px', borderRadius: '6px', fontSize: '12px', background: COLORS.dangerText, border: 'none', color: '#111', cursor: deleteLoading ? 'not-allowed' : 'pointer', fontWeight: 600 }}>
                        {deleteLoading ? 'Deleting…' : 'Yes, Delete'}
                      </button>
                      <button onClick={() => setDeleteConfirming(false)} disabled={deleteLoading}
                        style={{ padding: '7px 14px', borderRadius: '6px', fontSize: '12px', background: 'none', border: `1px solid ${COLORS.border}`, color: '#aaa', cursor: 'pointer' }}>
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {detail && locker && isEditing && (
            <div>
              {editError && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px', marginBottom: '16px' }}>{editError}</div>}

              <div style={{ marginBottom: '12px' }}>
                <span style={fieldLabelStyle}>Locker Number</span>
                <input type="text" value={editForm.locker_number ?? ''} onChange={(e) => setEditForm({ ...editForm, locker_number: e.target.value })} style={inputStyle} />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <span style={fieldLabelStyle}>Physical Position</span>
                <input type="text" value={editForm.physical_position ?? ''} onChange={(e) => setEditForm({ ...editForm, physical_position: e.target.value })} style={inputStyle} />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <span style={fieldLabelStyle}>Size</span>
                <select value={editForm.size_id ?? ''} onChange={(e) => setEditForm({ ...editForm, size_id: e.target.value })} style={inputStyle}>
                  <option value="">Select a size</option>
                  {LOCKER_SIZE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '8px', marginTop: '20px' }}>
                <button onClick={() => void handleSaveEdit()} disabled={editLoading}
                  style={{ padding: '8px 16px', borderRadius: '6px', fontSize: '13px', background: '#0071e3', border: 'none', color: '#fff', cursor: editLoading ? 'not-allowed' : 'pointer', fontWeight: 600 }}>
                  {editLoading ? 'Saving…' : 'Save Changes'}
                </button>
                <button onClick={() => setIsEditing(false)} disabled={editLoading}
                  style={{ padding: '8px 16px', borderRadius: '6px', fontSize: '13px', background: 'none', border: `1px solid ${COLORS.border}`, color: '#aaa', cursor: 'pointer' }}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
