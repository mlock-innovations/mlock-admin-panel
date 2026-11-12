import { describe, it, expect } from 'vitest';
import {
  EMPTY_CREATE_FORM,
  REQUIRED_FIELDS_MESSAGE,
  buildCreatePayload,
  type CreateFormInput,
} from '../../features/stations/lib/station-create';
import { defaultOperatingHours } from '../../features/stations/lib/station-hours';

function validInput(): CreateFormInput {
  return {
    values: {
      ...EMPTY_CREATE_FORM,
      name: ' Test Station ',
      address_line1: '1 Main St',
      city: 'Indore',
      state: 'Madhya Pradesh',
      pincode: '452001',
    },
    latitude: '22.7196',
    longitude: '75.8577',
    isIndoor: true,
    hours: defaultOperatingHours(),
    amenityCodes: ['wheelchair'],
  };
}

describe('buildCreatePayload', () => {
  it('asks for every required field', () => {
    for (const key of ['name', 'address_line1', 'city', 'state', 'pincode'] as const) {
      const input = validInput();
      input.values[key] = '';
      expect(buildCreatePayload(input)).toEqual({ error: REQUIRED_FIELDS_MESSAGE });
    }
  });

  it('treats a whitespace-only required field as blank', () => {
    const input = validInput();
    input.values.city = '   ';
    expect(buildCreatePayload(input)).toEqual({ error: REQUIRED_FIELDS_MESSAGE });
  });

  it('rejects a latitude outside -90 to 90', () => {
    const input = validInput();
    input.latitude = '95';
    expect(buildCreatePayload(input)).toEqual({ error: 'Latitude must be a number between -90 and 90.' });
  });

  it('rejects a missing longitude', () => {
    const input = validInput();
    input.longitude = '';
    expect(buildCreatePayload(input)).toEqual({ error: 'Longitude must be a number between -180 and 180.' });
  });

  it('trims the values and leaves blank optional fields out', () => {
    const result = buildCreatePayload(validInput());
    expect(result).toEqual({
      payload: {
        name: 'Test Station',
        address_line1: '1 Main St',
        city: 'Indore',
        state: 'Madhya Pradesh',
        pincode: '452001',
        is_indoor: true,
        latitude: 22.7196,
        longitude: 75.8577,
        operating_hours: defaultOperatingHours(),
        amenity_codes: ['wheelchair'],
      },
    });
    if ('payload' in result) {
      expect(result.payload.address_line2).toBeUndefined();
      expect(result.payload.contact_phone).toBeUndefined();
    }
  });

  it('includes optional fields when they are filled', () => {
    const input = validInput();
    input.values.address_line2 = ' Floor 2 ';
    input.values.area = 'Vijay Nagar';
    input.values.landmark = 'Near the mall';
    input.values.contact_phone = '9826080407';
    const result = buildCreatePayload(input);
    expect('payload' in result && result.payload.address_line2).toBe('Floor 2');
    expect('payload' in result && result.payload.area).toBe('Vijay Nagar');
    expect('payload' in result && result.payload.landmark).toBe('Near the mall');
    expect('payload' in result && result.payload.contact_phone).toBe('9826080407');
  });

  it('passes the indoor flag and amenities through', () => {
    const input = validInput();
    input.isIndoor = false;
    input.amenityCodes = [];
    const result = buildCreatePayload(input);
    expect('payload' in result && result.payload.is_indoor).toBe(false);
    expect('payload' in result && result.payload.amenity_codes).toEqual([]);
  });
});
