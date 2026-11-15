import ToneTag from '@/components/shared/ToneTag';
import { stationTypeLabel } from '../lib/station-display';
import type { Station } from '../types/station.types';

export function StationTypeTag({ station }: { station: Station }) {
  const label = stationTypeLabel(station);
  return label ? <ToneTag tone="neutral">{label}</ToneTag> : <span className="text-muted-foreground">—</span>;
}
