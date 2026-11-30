// Turns a station status into the CSS class names used by the map pins.
// Colours live in stations-map.css and come from styles/theme.css.
// The first three are station statuses (the Stations page). The last four are health states (the Dashboard map).
const KNOWN_STATUSES = ['active', 'inactive', 'maintenance', 'healthy', 'attention', 'critical', 'idle'] as const;

export function pinClassName(status: string, selected: boolean): string {
  const key = status.trim().toLowerCase();
  const tone = (KNOWN_STATUSES as readonly string[]).includes(key) ? key : 'other';
  return ['mlock-pin', `mlock-pin--${tone}`, selected ? 'mlock-pin--selected' : ''].filter(Boolean).join(' ');
}
