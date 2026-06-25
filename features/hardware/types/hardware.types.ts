export interface HardwareAlert {
  id: string;
  alert_type: string;
  severity: string;
  message: string;
  is_acknowledged: boolean;
  acknowledged_at: string | null;
  resolved_at: string | null;
  created_at: string;
  station_name: string;
  station_city: string;
  locker_number: string | null;
}

export interface HardwareCommand {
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
  station_name: string;
  locker_number: string;
}

export interface HardwareData {
  alerts: HardwareAlert[];
  commands: HardwareCommand[];
}
