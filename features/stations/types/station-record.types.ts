// Types for the station-search-service side of "station" — a different
// shape than Station in station.types.ts, which comes from booking-admin-service.
// This file covers what's needed to CREATE a station: location, amenities,
// operating hours, photos — none of which booking-admin-service's Station knows about.

export interface DayHours {
  open: string;
  close: string;
  closed: boolean;
}

export interface OperatingHours {
  monday: DayHours;
  tuesday: DayHours;
  wednesday: DayHours;
  thursday: DayHours;
  friday: DayHours;
  saturday: DayHours;
  sunday: DayHours;
}

export interface AmenityType {
  code: string;
  display_name: string;
}

export interface CreateStationPayload {
  name: string;
  address_line1: string;
  address_line2?: string;
  landmark?: string;
  area?: string;
  city: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
  operating_hours: OperatingHours;
  is_indoor?: boolean;
  contact_phone?: string;
  amenity_codes?: string[];
}

export interface CreatedStationRecord {
  id: string;
  name: string;
  [key: string]: unknown;
}
