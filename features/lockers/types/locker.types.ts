export interface Locker {
  id: string;
  locker_number: string;
  physical_position: string | null;
  status: string;
  door_status: string | null;
  esp32_unit_id: string | null;
  last_ping_at: string | null;
  size_id?: string;
  size_name: string | null;
  size: string | null;
  width_cm: number | null;
  height_cm: number | null;
  depth_cm: number | null;
}

export interface LockerWithStation extends Locker {
  station_name: string;
  station_city: string;
}

export interface ActiveBooking {
  id: string;
  status: string;
  scheduled_start: string;
  scheduled_end: string;
  final_amount_paise: number;
  user_name: string;
  user_phone: string;
}

export interface LockerCommand {
  id: string;
  command_type: string;
  status: string;
  initiated_by: string;
  retry_count: number;
  failure_reason: string | null;
  sent_at: string | null;
  acknowledged_at: string | null;
  executed_at: string | null;
  created_at: string;
}

export interface LockerAlert {
  id: string;
  alert_type: string;
  severity: string;
  message: string;
  is_acknowledged: boolean;
  created_at: string;
}

export interface LockerDetail {
  locker: LockerWithStation;
  activeBooking: ActiveBooking | null;
  recentCommands: LockerCommand[];
  recentAlerts: LockerAlert[];
}

export interface StationOption {
  id: string;
  name: string;
  city: string;
}

export interface StationWithLockers {
  station: StationOption;
  lockers: Locker[];
}
