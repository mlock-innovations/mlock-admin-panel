// How a locker is shown in the station detail. Colours come from theme slots in styles/theme.css.
const LOCKER_COLORS: Record<string, string> = {
  available: 'var(--c-success)',
  occupied: 'var(--c-accent)',
  maintenance: 'var(--c-warning)',
  reserved: 'var(--c-purple)',
};

// An unknown status looks like maintenance, which is how the old panel treated it.
export function lockerColor(status: string): string {
  return LOCKER_COLORS[status.trim().toLowerCase()] ?? LOCKER_COLORS.maintenance;
}

export function lockerSizeLabel(size: string | null): string {
  if (!size) return '\u2014';
  return size.charAt(0).toUpperCase() + size.slice(1);
}

export function lockerPositionLabel(row: number | null, column: number | null): string | null {
  if (row == null || column == null) return null;
  return `Row ${row}, Col ${column}`;
}
