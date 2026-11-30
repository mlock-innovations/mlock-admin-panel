export interface Locker {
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
  active_booking_scheduled_start: string | null;
  active_booking_scheduled_end: string | null;
}

export interface LockerWithStation extends Locker {
  station_id: string;
  station_name: string;
  station_city: string;
  /** True for lockers at a demo station. The server sets it. */
  is_demo?: boolean | null;
}

export interface ActiveBooking {
  id: string;
  status: string;
  scheduled_start: string;
  scheduled_end: string;
  actual_start: string | null;
  final_amount_paise: number;
  user_id: string;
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
  title: string;
  description: string;
  status: string;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  resolved_at: string | null;
  created_at: string;
  /** @deprecated The backend never sent this. Use title and description. Removed with the old panel. */
  message?: string;
  /** @deprecated The backend never sent this. Use acknowledged_at. Removed with the old panel. */
  is_acknowledged?: boolean;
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
