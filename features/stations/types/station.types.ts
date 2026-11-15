import type { OperatingHours, AmenityType } from './station-record.types';

export interface Station {
  id: string;
  name: string;
  city: string;
  state: string;
  status: string;
  address_line1: string;
  address_line2: string | null;
  pincode: string;
  area: string | null;
  landmark: string | null;
  contact_phone: string | null;
  wifi_ssid: string | null;
  wifi_password: string | null;
  is_indoor: boolean;
  mqtt_client_id: string | null;
  total_lockers: number;
  available_lockers: number;
  occupied_lockers: number;
  maintenance_lockers: number;
  last_heartbeat_at: string | null;
  created_at: string;
  /** True for the demo stations used for app store review. The server sets it. */
  is_demo?: boolean | null;
  /** Set only for soft-deleted stations (the Deleted view). Live stations leave it out or null. */
  deleted_at?: string | null;
  latitude?: number;
  longitude?: number;
  operating_hours?: OperatingHours;
  amenities?: AmenityType[];
}

export interface StationLocker {
  id: string;
  locker_number: string;
  row_position: number | null;
  column_position: number | null;
  status: string;
  door_status: string | null;
  esp32_unit_id: string | null;
  last_ping_at: string | null;
  size: string | null;
  width_cm: number | null;
  height_cm: number | null;
  depth_cm: number | null;
}

export interface StationDetail {
  station: Station;
  lockers: StationLocker[];
}

export interface HeartbeatLabel {
  text: string;
  color: string;
}
