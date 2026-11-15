export interface StationInput {
  id: string;
  name: string;
  city: string;
}

export interface StationOption {
  id: string;
  name: string;
  city: string;
  /** What the person sees in the dropdown and on the confirm step. */
  label: string;
}

const ID_PREFIX_LENGTH = 8;

function baseLabel(name: string, city: string): string {
  return city === '' ? name : `${name}, ${city}`;
}

// Turns the stations into dropdown entries. Two stations that would look identical
// ("Oversight Station A, Indore" twice) get the start of their id added, so nobody
// can pick the wrong one by accident. Stations that are already distinct stay clean.
export function buildStationOptions(stations: readonly StationInput[]): StationOption[] {
  const cleaned = stations.map((station) => ({
    id: station.id,
    name: station.name.trim(),
    city: station.city.trim(),
  }));

  const appearances = new Map<string, number>();
  for (const station of cleaned) {
    const key = baseLabel(station.name, station.city);
    appearances.set(key, (appearances.get(key) ?? 0) + 1);
  }

  return cleaned
    .map((station) => {
      const base = baseLabel(station.name, station.city);
      const clashes = (appearances.get(base) ?? 0) > 1;
      const label = clashes ? `${base} (${station.id.slice(0, ID_PREFIX_LENGTH)})` : base;
      return { ...station, label };
    })
    .sort((a, b) => a.label.localeCompare(b.label) || a.id.localeCompare(b.id));
}
