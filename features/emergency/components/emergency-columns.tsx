import type { DataTableColumn } from '@/components/data-table/DataTable';
import StatusBadge from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { formatRelativeTime, formatShortId } from '@/utils/formatters';
import { statusLabel } from '../lib/emergency-list';
import type { EmergencyStationStatus } from '../types/emergency.types';

export function buildEmergencyColumns(onOpen: (station: EmergencyStationStatus) => void): DataTableColumn<EmergencyStationStatus>[] {
  return [
    {
      key: 'station',
      header: 'Station',
      render: (station) => (
        <div>
          <div className="font-medium text-foreground">{station.station_name}</div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{station.station_city}</span>
            <span className="font-mono opacity-70">{formatShortId(station.station_id)}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'emergency',
      header: 'Emergency',
      render: (station) =>
        station.is_emergency ? <StatusBadge status="critical" label="In emergency" /> : <StatusBadge status="healthy" label="Normal" />,
    },
    {
      key: 'status',
      header: 'Station status',
      render: (station) => <span className="text-sm text-muted-foreground">{statusLabel(station.current_status)}</span>,
    },
    {
      key: 'since',
      header: 'Since',
      render: (station) =>
        station.emergency_data ? (
          <div>
            <div className="text-sm text-foreground">{formatRelativeTime(station.emergency_data.triggered_at)}</div>
            <div className="text-xs text-muted-foreground">by {station.emergency_data.triggered_by_name}</div>
          </div>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      render: (station) => (
        <Button
          type="button"
          size="sm"
          variant={station.is_emergency ? 'outline' : 'destructive'}
          onClick={(event) => {
            event.stopPropagation();
            onOpen(station);
          }}
        >
          {station.is_emergency ? 'Restore' : 'Take offline'}
        </Button>
      ),
    },
  ];
}
