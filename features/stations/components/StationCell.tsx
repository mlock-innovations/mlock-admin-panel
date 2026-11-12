import { MapPin } from 'lucide-react';
import EntityCell from '@/components/shared/EntityCell';
import IconTile from '@/components/shared/IconTile';
import ToneTag from '@/components/shared/ToneTag';
import { isDemoRecord } from '@/lib/demo';
import { stationSubtitle, stationTone } from '../lib/station-display';
import type { Station } from '../types/station.types';

export function StationCell({ station }: { station: Station }) {
  return (
    <div className="flex items-center gap-3">
      <IconTile icon={MapPin} tone={stationTone(station.status)} />
      <EntityCell primary={station.name} secondary={stationSubtitle(station)} />
      {isDemoRecord(station) ? <ToneTag tone="warning">Demo</ToneTag> : null}
    </div>
  );
}
