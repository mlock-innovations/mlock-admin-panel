'use client';

import { useState } from 'react';
import { useCreateStation } from '../hooks/useCreateStation';
import { COLORS } from '@/utils/constants';
import type { CreateStationPayload, OperatingHours, DayHours } from '../types/station-record.types';

const DAYS: [keyof OperatingHours, string][] = [
  ['monday', 'Monday'], ['tuesday', 'Tuesday'], ['wednesday', 'Wednesday'],
  ['thursday', 'Thursday'], ['friday', 'Friday'], ['saturday', 'Saturday'], ['sunday', 'Sunday'],
];

const DEFAULT_HOURS: DayHours = { open: '06:00', close: '22:00', closed: false };

function defaultOperatingHours(): OperatingHours {
  return {
    monday: { ...DEFAULT_HOURS }, tuesday: { ...DEFAULT_HOURS }, wednesday: { ...DEFAULT_HOURS },
    thursday: { ...DEFAULT_HOURS }, friday: { ...DEFAULT_HOURS },
    saturday: { ...DEFAULT_HOURS }, sunday: { ...DEFAULT_HOURS },
  };
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 10px', fontSize: '13px', background: '#0a0a0a',
  border: `1px solid ${COLORS.border}`, borderRadius: '6px', color: COLORS.text,
  outline: 'none', marginTop: '4px',
};

const fieldLabelStyle: React.CSSProperties = {
  fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em',
};

interface AddStationPanelProps {
  onClose: () => void;
  onCreated: () => void;
}

export function AddStationPanel({ onClose, onCreated }: AddStationPanelProps) {
  const {
    amenityTypes, amenityTypesLoading,
    createLoading, createError, createdStation, createStation,
    photoUploadLoading, photoUploadError, uploadPhoto,
  } = useCreateStation();

  const [form, setForm] = useState<Partial<CreateStationPayload>>({ is_indoor: true });
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [hours, setHours] = useState<OperatingHours>(defaultOperatingHours());
  const [selectedAmenities, setSelectedAmenities] = useState<Set<string>>(new Set());
  const [validationError, setValidationError] = useState('');
  const [uploadedCount, setUploadedCount] = useState(0);

  function field(key: keyof CreateStationPayload, label: string) {
    return (
      <div style={{ marginBottom: '12px' }}>
        <span style={fieldLabelStyle}>{label}</span>
        <input
          type="text"
          value={(form[key] as string) ?? ''}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          style={inputStyle}
        />
      </div>
    );
  }

  function toggleAmenity(code: string) {
    const next = new Set(selectedAmenities);
    if (next.has(code)) next.delete(code); else next.add(code);
    setSelectedAmenities(next);
  }

  function updateDay(day: keyof OperatingHours, field: keyof DayHours, value: string | boolean) {
    setHours({ ...hours, [day]: { ...hours[day], [field]: value } });
  }

  async function handleSubmit() {
    setValidationError('');
    if (!form.name || !form.address_line1 || !form.city || !form.state || !form.pincode) {
      setValidationError('Name, address, city, state, and pincode are required.');
      return;
    }
    const latNum = parseFloat(lat);
    const lngNum = parseFloat(lng);
    if (isNaN(latNum) || latNum < -90 || latNum > 90) {
      setValidationError('Latitude must be a number between -90 and 90.');
      return;
    }
    if (isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
      setValidationError('Longitude must be a number between -180 and 180.');
      return;
    }

    await createStation({
      name: form.name,
      address_line1: form.address_line1,
      address_line2: form.address_line2,
      landmark: form.landmark,
      area: form.area,
      city: form.city,
      state: form.state,
      pincode: form.pincode,
      contact_phone: form.contact_phone,
      is_indoor: form.is_indoor,
      latitude: latNum,
      longitude: lngNum,
      operating_hours: hours,
      amenity_codes: Array.from(selectedAmenities),
    });
  }

  async function handlePhotoSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !createdStation) return;
    const success = await uploadPhoto(createdStation.id, file);
    if (success) setUploadedCount((c) => c + 1);
    e.target.value = '';
  }

  function handleDoneAndClose() {
    onCreated();
    onClose();
  }

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 40, backdropFilter: 'blur(2px)' }} />
      <div style={{
        position: 'fixed', top: 0, right: 0, bottom: 0, width: '560px',
        background: '#111', borderLeft: `1px solid ${COLORS.border}`,
        zIndex: 50, overflowY: 'auto', display: 'flex', flexDirection: 'column',
      }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, background: '#111', zIndex: 1 }}>
          <div style={{ fontSize: '15px', fontWeight: '600', color: COLORS.text }}>
            {createdStation ? 'Add Photos' : 'Add Station'}
          </div>
          <button onClick={onClose} style={{ background: 'none', border: `1px solid ${COLORS.border}`, color: COLORS.textMuted, borderRadius: '6px', padding: '6px 12px', cursor: 'pointer', fontSize: '13px' }}>Close</button>
        </div>

        <div style={{ padding: '24px', flex: 1 }}>
          {!createdStation && (
            <>
              {validationError && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px', marginBottom: '16px' }}>{validationError}</div>}
              {createError && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px', marginBottom: '16px' }}>{createError}</div>}

              {field('name', 'Station Name')}
              {field('address_line1', 'Address Line 1')}
              {field('address_line2', 'Address Line 2')}
              {field('area', 'Area')}
              {field('city', 'City')}
              {field('state', 'State')}
              {field('pincode', 'Pincode')}
              {field('landmark', 'Landmark')}
              {field('contact_phone', 'Contact Phone')}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <span style={fieldLabelStyle}>Latitude</span>
                  <input type="text" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="e.g. 22.7196" style={inputStyle} />
                </div>
                <div>
                  <span style={fieldLabelStyle}>Longitude</span>
                  <input type="text" value={lng} onChange={(e) => setLng(e.target.value)} placeholder="e.g. 75.8577" style={inputStyle} />
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 0', fontSize: '13px', color: '#ccc', cursor: 'pointer', marginBottom: '16px' }}>
                <input type="checkbox" checked={form.is_indoor ?? true} onChange={(e) => setForm({ ...form, is_indoor: e.target.checked })} />
                Indoor Station
              </label>

              <div style={{ marginTop: '20px', marginBottom: '16px' }}>
                <div style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>Operating Hours</div>
                {DAYS.map(([key, label]) => (
                  <div key={key} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 1fr auto', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '12px', color: '#aaa' }}>{label}</span>
                    <input type="time" value={hours[key].open} disabled={hours[key].closed}
                      onChange={(e) => updateDay(key, 'open', e.target.value)} style={{ ...inputStyle, marginTop: 0, opacity: hours[key].closed ? 0.4 : 1 }} />
                    <input type="time" value={hours[key].close} disabled={hours[key].closed}
                      onChange={(e) => updateDay(key, 'close', e.target.value)} style={{ ...inputStyle, marginTop: 0, opacity: hours[key].closed ? 0.4 : 1 }} />
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#888', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                      <input type="checkbox" checked={hours[key].closed} onChange={(e) => updateDay(key, 'closed', e.target.checked)} />
                      Closed
                    </label>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: '20px', marginBottom: '20px' }}>
                <div style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>Amenities</div>
                {amenityTypesLoading ? (
                  <div style={{ fontSize: '12px', color: COLORS.textFaint }}>Loading…</div>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                    {amenityTypes.map((a) => (
                      <label key={a.code} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#ccc', cursor: 'pointer' }}>
                        <input type="checkbox" checked={selectedAmenities.has(a.code)} onChange={() => toggleAmenity(a.code)} />
                        {a.display_name}
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <button onClick={() => void handleSubmit()} disabled={createLoading}
                style={{ padding: '10px 20px', borderRadius: '6px', fontSize: '13px', background: '#0071e3', border: 'none', color: '#fff', cursor: createLoading ? 'not-allowed' : 'pointer', fontWeight: 600 }}>
                {createLoading ? 'Creating…' : 'Create Station'}
              </button>
            </>
          )}

          {createdStation && (
            <>
              <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: '8px', padding: '16px', marginBottom: '20px' }}>
                <div style={{ fontSize: '13px', color: '#30d158' }}>Station "{createdStation.name}" created successfully.</div>
                <div style={{ fontSize: '12px', color: COLORS.textFaint, marginTop: '4px' }}>
                  It's currently inactive by default — activate it from the station detail panel once photos are added.
                </div>
              </div>

              {photoUploadError && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px', marginBottom: '16px' }}>{photoUploadError}</div>}

              <div style={{ marginBottom: '20px' }}>
                <span style={fieldLabelStyle}>Upload Photo</span>
                <input type="file" accept="image/*" onChange={(e) => void handlePhotoSelected(e)} disabled={photoUploadLoading} style={{ ...inputStyle, padding: '8px' }} />
                {uploadedCount > 0 && (
                  <div style={{ fontSize: '12px', color: '#30d158', marginTop: '8px' }}>{uploadedCount} photo{uploadedCount !== 1 ? 's' : ''} uploaded.</div>
                )}
              </div>

              <button onClick={handleDoneAndClose}
                style={{ padding: '10px 20px', borderRadius: '6px', fontSize: '13px', background: '#0071e3', border: 'none', color: '#fff', cursor: 'pointer', fontWeight: 600 }}>
                Done
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
