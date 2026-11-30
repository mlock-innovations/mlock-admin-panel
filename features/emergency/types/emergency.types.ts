export interface EmergencyData {
  previous_status: string;
  triggered_at: string;
  triggered_by_admin_id: string;
  triggered_by_name: string;
  reason: string;
  /** The lockers this emergency moved to maintenance. Missing on records made before the backend saved it. */
  locker_ids?: string[] | undefined;
}

export interface EmergencyStationStatus {
  station_id: string;
  station_name: string;
  station_city: string;
  current_status: string;
  is_emergency: boolean;
  emergency_data: EmergencyData | null;
}

export interface EmergencyOfflineResult {
  station_id: string;
  station_name: string;
  previous_status: string;
  lockers_set_to_maintenance: number;
  triggered_at: string;
}

export interface EmergencyRestoreResult {
  station_id: string;
  restored_to_status: string;
  lockers_restored: number;
  was_triggered_at: string;
  was_triggered_by: string;
}
