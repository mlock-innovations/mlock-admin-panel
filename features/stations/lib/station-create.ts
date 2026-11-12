import type { CreateStationPayload, OperatingHours } from '../types/station-record.types';
import { parseCoordinates } from './station-edit';

// The plain text boxes of the Add Station form.
export type CreateTextField =
  | 'name'
  | 'address_line1'
  | 'address_line2'
  | 'area'
  | 'city'
  | 'state'
  | 'pincode'
  | 'landmark'
  | 'contact_phone';

export type CreateFormValues = Record<CreateTextField, string>;

export const EMPTY_CREATE_FORM: CreateFormValues = {
  name: '',
  address_line1: '',
  address_line2: '',
  area: '',
  city: '',
  state: '',
  pincode: '',
  landmark: '',
  contact_phone: '',
};

export const REQUIRED_FIELDS_MESSAGE = 'Name, address, city, state, and pincode are required.';

const REQUIRED_FIELDS: CreateTextField[] = ['name', 'address_line1', 'city', 'state', 'pincode'];

export interface CreateFormInput {
  values: CreateFormValues;
  latitude: string;
  longitude: string;
  isIndoor: boolean;
  hours: OperatingHours;
  amenityCodes: string[];
}

export type CreateValidation = { payload: CreateStationPayload } | { error: string };

// A blank optional box is left out of the request instead of being sent as an empty string.
function optional(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

// Checks the form. Returns the request to send, or a plain-language problem to show.
export function buildCreatePayload(input: CreateFormInput): CreateValidation {
  const { values } = input;
  if (REQUIRED_FIELDS.some((key) => values[key].trim() === '')) {
    return { error: REQUIRED_FIELDS_MESSAGE };
  }

  const coordinates = parseCoordinates(input.latitude, input.longitude);
  if ('error' in coordinates) return { error: coordinates.error };

  return {
    payload: {
      name: values.name.trim(),
      address_line1: values.address_line1.trim(),
      address_line2: optional(values.address_line2),
      landmark: optional(values.landmark),
      area: optional(values.area),
      city: values.city.trim(),
      state: values.state.trim(),
      pincode: values.pincode.trim(),
      contact_phone: optional(values.contact_phone),
      is_indoor: input.isIndoor,
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      operating_hours: input.hours,
      amenity_codes: input.amenityCodes,
    },
  };
}
