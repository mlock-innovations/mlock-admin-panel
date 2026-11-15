import type { DataTableColumn } from '@/components/data-table/DataTable';
import RowViewButton from '@/components/data-table/RowViewButton';
import EntityCell from '@/components/shared/EntityCell';
import StatusBadge from '@/components/shared/StatusBadge';
import { formatAddedDate, stationAddressNote, stationStatusVariant } from '../lib/station-display';
import type { Station } from '../types/station.types';
import { HeartbeatText } from './HeartbeatText';
import { LockerBreakdown } from './LockerBreakdown';
import { OccupancyCell } from './OccupancyCell';
import { StationCell } from './StationCell';
import { StationTypeTag } from './StationTypeTag';

export function buildStationColumns(onOpen: (station: Station) => void): DataTableColumn<Station>[] {
  return [
    { key: 'station', header: 'Station', render: (station) => <StationCell station={station} /> },
    {
      key: 'status',
      header: 'Status',
      render: (station) => <StatusBadge status={stationStatusVariant(station.status)} label={station.status} />,
    },
    {
      key: 'location',
      header: 'Location',
      className: 'max-w-[240px]',
      render: (station) => <EntityCell primary={station.address_line1} secondary={stationAddressNote(station)} />,
    },
    { key: 'lockers', header: 'Lockers', render: (station) => <LockerBreakdown station={station} /> },
    { key: 'occupancy', header: 'Occupancy', render: (station) => <OccupancyCell station={station} /> },
    {
      key: 'contact',
      header: 'Contact',
      render: (station) => <span className="text-muted-foreground">{station.contact_phone ?? '—'}</span>,
    },
    {
      key: 'type',
      header: 'Type',
      render: (station) => <StationTypeTag station={station} />,
    },
    { key: 'heartbeat', header: 'Last heartbeat', render: (station) => <HeartbeatText station={station} /> },
    {
      key: 'added',
      header: 'Added',
      render: (station) => <span className="text-muted-foreground">{formatAddedDate(station.created_at)}</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      className: 'w-24',
      render: (station) => <RowViewButton ariaLabel={`View ${station.name}`} onView={() => onOpen(station)} />,
    },
  ];
}
