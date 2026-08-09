'use client';

import { useState } from 'react';
import { useStationDetail } from '../hooks/useStationDetail';
import { StationHeartbeat, getHeartbeatLabel } from './StationHeartbeat';
import { LockerDetailPanel } from '@/features/lockers/components/LockerDetailPanel';
import { useStationPhotos } from '../hooks/useStationPhotos';
import { useCreateLocker } from '@/features/lockers/hooks/useCreateLocker';
import StatusBadge from '@/components/shared/StatusBadge';
import { formatDate } from '@/utils/formatters';
import { COLORS, STATION_STATUSES } from '@/utils/constants';
import type { StationEditPayload } from '../api/stations.api';
import type { Station } from '../types/station.types';

const LOCKER_STATUS_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  available:   { bg: '#0a1a0a', border: '#1a3a1a', text: '#30d158' },
  occupied:    { bg: '#0a1a2a', border: '#0a2a4a', text: '#0071e3' },
  maintenance: { bg: '#2a1a0a', border: '#4a2a0a', text: '#ff9f0a' },
  reserved:    { bg: '#1a0a2a', border: '#3a1a4a', text: '#bf5af2' },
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

function formFromStation(station: Station): StationEditPayload {
  return {
    name: station.name,
    address_line1: station.address_line1,
    address_line2: station.address_line2 ?? '',
    city: station.city,
    state: station.state,
    pincode: station.pincode,
    landmark: station.landmark ?? '',
    area: station.area,
    contact_phone: station.contact_phone ?? '',
    wifi_ssid: station.wifi_ssid ?? '',
    wifi_password: station.wifi_password ?? '',
    is_indoor: station.is_indoor,
  };
}

interface StationDetailPanelProps {
  stationId: string;
  onClose: () => void;
  onStatusChanged: () => void;
}

export function StationDetailPanel({ stationId, onClose, onStatusChanged }: StationDetailPanelProps) {
  const {
    detail, loading, error,
    statusLoading, statusError, changeStatus,
    editLoading, editError, editDetails,
    deleteLoading, deleteError, removeStation,
    refresh,
  } = useStationDetail(stationId);
  const {
    photos, loading: photosLoading, error: photosError,
    uploadLoading: photoUploadLoading, uploadError: photoUploadError,
    deleteLoadingId: photoDeleteLoadingId, deleteError: photoDeleteError,
    upload: uploadPhoto, remove: removePhoto,
  } = useStationPhotos(stationId);
  const [selectedLockerId, setSelectedLockerId] = useState<string | null>(null);
  const { createLoading: lockerCreateLoading, createError: lockerCreateError, createLocker } = useCreateLocker();
  const [isAddingLocker, setIsAddingLocker] = useState(false);
  const [lockerForm, setLockerForm] = useState({ lockerNumber: '', physicalPosition: '', sizeId: LOCKER_SIZE_OPTIONS[0].id });
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<StationEditPayload>({});
  const [deleteConfirming, setDeleteConfirming] = useState(false);

  async function handleStatusChange(newStatus: string) {
    const success = await changeStatus(newStatus);
    if (success) onStatusChanged();
  }

  function handleStartEdit() {
    if (detail) setEditForm(formFromStation(detail.station));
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
    const success = await removeStation();
    if (success) {
      onStatusChanged();
      onClose();
    }
  }
  async function handleAddLocker() {
    if (!lockerForm.lockerNumber || !lockerForm.physicalPosition) return;
    const result = await createLocker({
      stationId,
      sizeId: lockerForm.sizeId,
      lockerNumber: lockerForm.lockerNumber,
      physicalPosition: lockerForm.physicalPosition,
    });
    if (result) {
      setLockerForm({ lockerNumber: '', physicalPosition: '', sizeId: LOCKER_SIZE_OPTIONS[0].id });
      setIsAddingLocker(false);
      refresh();
    }
  }
  async function handlePhotoSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadPhoto(file);
    e.target.value = '';
  }

  function field(key: keyof StationEditPayload, label: string, type: 'text' | 'checkbox' = 'text') {
    if (type === 'checkbox') {
      return (
        <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 0', fontSize: '13px', color: '#ccc', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={Boolean(editForm[key])}
            onChange={(e) => setEditForm({ ...editForm, [key]: e.target.checked })}
          />
          {label}
        </label>
      );
    }
    return (
      <div key={key} style={{ marginBottom: '12px' }}>
        <span style={fieldLabelStyle}>{label}</span>
        <input
          type="text"
          value={(editForm[key] as string) ?? ''}
          onChange={(e) => setEditForm({ ...editForm, [key]: e.target.value })}
          style={inputStyle}
        />
      </div>
    );
  }

  const hb = getHeartbeatLabel(detail?.station.last_heartbeat_at ?? null);

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 40, backdropFilter: 'blur(2px)' }} />
      <div style={{
        position: 'fixed', top: 0, right: 0, bottom: 0, width: '540px',
        background: '#111', borderLeft: `1px solid ${COLORS.border}`,
        zIndex: 50, overflowY: 'auto', display: 'flex', flexDirection: 'column',
      }}>
        {/* Header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, background: '#111', zIndex: 1 }}>
          <div>
            <div style={{ fontSize: '13px', color: COLORS.textFaint, marginBottom: '4px' }}>Station Detail</div>
            <div style={{ fontSize: '15px', fontWeight: '600', color: COLORS.text }}>{detail?.station.name ?? '—'}</div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            {detail && !isEditing && (
              <button onClick={handleStartEdit} style={{ background: 'none', border: `1px solid ${COLORS.border}`, color: '#0071e3', borderRadius: '6px', padding: '6px 12px', cursor: 'pointer', fontSize: '13px' }}>Edit</button>
            )}
            <button onClick={onClose} style={{ background: 'none', border: `1px solid ${COLORS.border}`, color: COLORS.textMuted, borderRadius: '6px', padding: '6px 12px', cursor: 'pointer', fontSize: '13px' }}>Close</button>
          </div>
        </div>

        <div style={{ padding: '24px', flex: 1 }}>
          {loading && <div style={{ color: COLORS.textFaint, fontSize: '13px', paddingTop: '32px', textAlign: 'center' }}>Loading…</div>}
          {error && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px' }}>{error}</div>}

          {detail && !isEditing && (
            <>
              {/* Status + heartbeat */}
              <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: '8px', padding: '16px', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <StatusBadge status={detail.station.status === 'active' ? 'active' : detail.station.status === 'maintenance' ? 'warning' : 'inactive'} label={detail.station.status} />
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '11px', color: COLORS.textFaint }}>Last Heartbeat</div>
                  <div style={{ fontSize: '13px', color: hb.color, marginTop: '2px', fontWeight: '500' }}>{hb.text}</div>
                </div>
              </div>

              {/* Info rows */}
              {([
                ['City', `${detail.station.city}, ${detail.station.state}`],
                ['Area', detail.station.area],
                ['Address', detail.station.address_line1],
                ['Landmark', detail.station.landmark ?? '—'],
                ['Contact Phone', detail.station.contact_phone ?? '—'],
                ['MQTT Client', detail.station.mqtt_client_id ?? '—'],
                ['Added', formatDate(detail.station.created_at)],
              ] as [string, string][]).map(([label, value]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '8px 0', borderBottom: '1px solid #1a1a1a' }}>
                  <span style={{ fontSize: '12px', color: COLORS.textFaint, flexShrink: 0 }}>{label}</span>
                  <span style={{ fontSize: '13px', color: '#ccc', textAlign: 'right', maxWidth: '320px' }}>{value}</span>
                </div>
              ))}

              {/* Locker counts */}
              <div style={{ marginTop: '20px' }}>
                <div style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>Locker Summary</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '8px' }}>
                  {[
                    ['Total',       detail.station.total_lockers,       '#aaa'],
                    ['Available',   detail.station.available_lockers,   '#30d158'],
                    ['Occupied',    detail.station.occupied_lockers,    '#0071e3'],
                    ['Maintenance', detail.station.maintenance_lockers, '#ff9f0a'],
                  ].map(([label, count, color]) => (
                    <div key={label as string} style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: '6px', padding: '10px', textAlign: 'center' }}>
                      <div style={{ fontSize: '18px', fontWeight: '600', color: color as string }}>{count as number}</div>
                      <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>{label as string}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Lockers grid — click to open detail */}
              {detail.lockers.length > 0 && (
                <div style={{ marginTop: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <div style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Lockers
                    </div>
                    <div style={{ fontSize: '11px', color: COLORS.textFaint }}>
                      Click a locker to inspect
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                    {detail.lockers.map((l) => {
                      const colors = LOCKER_STATUS_COLORS[l.status] ?? LOCKER_STATUS_COLORS.maintenance;
                      const isSelected = l.id === selectedLockerId;
                      return (
                        <div
                          key={l.id}
                          onClick={() => setSelectedLockerId(l.id === selectedLockerId ? null : l.id)}
                          style={{
                            background: isSelected ? colors.bg : COLORS.card,
                            border: `1px solid ${isSelected ? colors.border : COLORS.borderLight}`,
                            borderRadius: '6px', padding: '10px',
                            cursor: 'pointer', transition: 'all 0.15s',
                          }}
                          onMouseEnter={(e) => {
                            if (!isSelected) (e.currentTarget as HTMLDivElement).style.borderColor = colors.border;
                          }}
                          onMouseLeave={(e) => {
                            if (!isSelected) (e.currentTarget as HTMLDivElement).style.borderColor = COLORS.borderLight;
                          }}
                        >
                          <div style={{ fontSize: '13px', fontWeight: '600', color: colors.text }}>{l.locker_number}</div>
                          <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>{l.size_name ?? l.size ?? '—'}</div>
                          <div style={{ fontSize: '11px', color: '#444', marginTop: '2px' }}>{l.status}</div>
                          {l.physical_position && (
                            <div style={{ fontSize: '10px', color: '#333', marginTop: '2px' }}>{l.physical_position}</div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Add Locker */}
              <div style={{ marginTop: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <div style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {detail.lockers.length === 0 ? 'No Lockers Yet' : 'Add Another Locker'}
                  </div>
                  <button onClick={() => setIsAddingLocker(!isAddingLocker)}
                    style={{ fontSize: '12px', color: '#0071e3', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                    {isAddingLocker ? 'Cancel' : '+ Add Locker'}
                  </button>
                </div>
                {lockerCreateError && <div style={{ fontSize: '12px', color: COLORS.dangerText, marginBottom: '8px' }}>{lockerCreateError}</div>}
                {isAddingLocker && (
                  <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: '8px', padding: '14px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                      <div>
                        <span style={fieldLabelStyle}>Locker Number</span>
                        <input type="text" value={lockerForm.lockerNumber}
                          onChange={(e) => setLockerForm({ ...lockerForm, lockerNumber: e.target.value })}
                          style={inputStyle} placeholder="e.g. L04" />
                      </div>
                      <div>
                        <span style={fieldLabelStyle}>Physical Position</span>
                        <input type="text" value={lockerForm.physicalPosition}
                          onChange={(e) => setLockerForm({ ...lockerForm, physicalPosition: e.target.value })}
                          style={inputStyle} placeholder="e.g. row-1-col-1" />
                      </div>
                    </div>
                    <div style={{ marginBottom: '12px' }}>
                      <span style={fieldLabelStyle}>Size</span>
                      <select value={lockerForm.sizeId}
                        onChange={(e) => setLockerForm({ ...lockerForm, sizeId: e.target.value })}
                        style={inputStyle}>
                        {LOCKER_SIZE_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>{opt.label}</option>
                        ))}
                      </select>
                    </div>
                    <div style={{ fontSize: '11px', color: COLORS.textFaint, marginBottom: '10px' }}>
                      New lockers start in "maintenance" status until ESP32 hardware is paired.
                    </div>
                    <button onClick={() => void handleAddLocker()} disabled={lockerCreateLoading}
                      style={{ padding: '7px 14px', borderRadius: '6px', fontSize: '12px', background: '#0071e3', border: 'none', color: '#fff', cursor: lockerCreateLoading ? 'not-allowed' : 'pointer', fontWeight: 600 }}>
                      {lockerCreateLoading ? 'Creating…' : 'Create Locker'}
                    </button>
                  </div>
                )}
              </div>

              {/* Photos */}
              <div style={{ marginTop: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <div style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Photos</div>
                  <label style={{ fontSize: '12px', color: '#0071e3', cursor: photoUploadLoading ? 'not-allowed' : 'pointer' }}>
                    {photoUploadLoading ? 'Uploading…' : '+ Add Photo'}
                    <input type="file" accept="image/*" onChange={(e) => void handlePhotoSelected(e)} disabled={photoUploadLoading} style={{ display: 'none' }} />
                  </label>
                </div>
                {photosError && <div style={{ fontSize: '12px', color: COLORS.dangerText, marginBottom: '8px' }}>{photosError}</div>}
                {photoUploadError && <div style={{ fontSize: '12px', color: COLORS.dangerText, marginBottom: '8px' }}>{photoUploadError}</div>}
                {photoDeleteError && <div style={{ fontSize: '12px', color: COLORS.dangerText, marginBottom: '8px' }}>{photoDeleteError}</div>}
                {photosLoading ? (
                  <div style={{ fontSize: '12px', color: COLORS.textFaint, padding: '12px 0' }}>Loading photos…</div>
                ) : photos.length === 0 ? (
                  <div style={{ fontSize: '12px', color: COLORS.textFaint, padding: '12px 0' }}>No photos yet.</div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                    {photos.map((p) => (
                      <div key={p.id} style={{ position: 'relative', borderRadius: '6px', overflow: 'hidden', border: `1px solid ${COLORS.borderLight}` }}>
                        <img src={p.url} alt="" style={{ width: '100%', height: '90px', objectFit: 'cover', display: 'block' }} />
                        <button
                          onClick={() => void removePhoto(p.id)}
                          disabled={photoDeleteLoadingId === p.id}
                          style={{
                            position: 'absolute', top: '4px', right: '4px',
                            background: 'rgba(0,0,0,0.7)', border: 'none', borderRadius: '4px',
                            color: '#fff', fontSize: '11px', padding: '2px 6px',
                            cursor: photoDeleteLoadingId === p.id ? 'not-allowed' : 'pointer',
                          }}
                        >
                          {photoDeleteLoadingId === p.id ? '…' : '✕'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {/* Status change */}
              <div style={{ marginTop: '28px', paddingTop: '20px', borderTop: '1px solid #1a1a1a' }}>
                <div style={{ fontSize: '12px', color: COLORS.textFaint, marginBottom: '10px' }}>Change Station Status</div>
                {statusError && <div style={{ fontSize: '12px', color: COLORS.dangerText, marginBottom: '8px' }}>{statusError}</div>}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {STATION_STATUSES.filter((s) => s !== detail.station.status).map((s) => (
                    <button key={s} onClick={() => void handleStatusChange(s)} disabled={statusLoading}
                      style={{ padding: '7px 14px', borderRadius: '6px', fontSize: '12px', background: '#1a1a1a', border: `1px solid ${COLORS.border}`, color: statusLoading ? '#444' : '#aaa', cursor: statusLoading ? 'not-allowed' : 'pointer', textTransform: 'capitalize' }}>
                      {statusLoading ? '…' : `Set ${s}`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Danger zone — delete */}
              <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: `1px solid ${COLORS.dangerBorder}` }}>
                <div style={{ fontSize: '12px', color: COLORS.dangerText, marginBottom: '10px' }}>Danger Zone</div>
                {deleteError && <div style={{ fontSize: '12px', color: COLORS.dangerText, marginBottom: '8px' }}>{deleteError}</div>}
                {!deleteConfirming ? (
                  <button onClick={() => setDeleteConfirming(true)}
                    style={{ padding: '7px 14px', borderRadius: '6px', fontSize: '12px', background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, cursor: 'pointer' }}>
                    Delete Station
                  </button>
                ) : (
                  <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, borderRadius: '8px', padding: '14px' }}>
                    <div style={{ fontSize: '13px', color: COLORS.dangerText, marginBottom: '10px' }}>
                      This will delete this station and all {detail.station.total_lockers} of its lockers. This cannot be undone from the UI. Are you sure?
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

          {detail && isEditing && (
            <div>
              {editError && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px', marginBottom: '16px' }}>{editError}</div>}

              {field('name', 'Name')}
              {field('address_line1', 'Address Line 1')}
              {field('address_line2', 'Address Line 2')}
              {field('area', 'Area')}
              {field('city', 'City')}
              {field('state', 'State')}
              {field('pincode', 'Pincode')}
              {field('landmark', 'Landmark')}
              {field('contact_phone', 'Contact Phone')}
              {field('wifi_ssid', 'WiFi SSID')}
              {field('wifi_password', 'WiFi Password')}
              {field('is_indoor', 'Indoor Station', 'checkbox')}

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

      {/* Locker detail panel — opens on top of station panel at z-index 60 */}
      {selectedLockerId && (
        <LockerDetailPanel
          lockerId={selectedLockerId}
          onClose={() => setSelectedLockerId(null)}
          onStatusChanged={() => {
            setSelectedLockerId(null);
            refresh();
          }}
        />
      )}
    </>
  );
}
