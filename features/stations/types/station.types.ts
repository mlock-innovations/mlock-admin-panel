export interface Station {
  id: string;
  name: string;
  city: string;
  state: string;
  status: string;
  address_line1: string;
  address_line2: string | null;
  pincode: string;
  area: string;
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
}

export interface StationLocker {
  id: string;
  locker_number: string;
  physical_position: string | null;
  status: string;
  door_status: string | null;
  esp32_unit_id: string | null;
  last_ping_at: string | null;
  size_name: string | null;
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
