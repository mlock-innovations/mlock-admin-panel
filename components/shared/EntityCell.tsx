interface EntityCellProps {
  primary: string;
  secondary?: string | null;
}

// A table cell with a main line and a smaller second line (a station and its area, a user and their email).
export default function EntityCell({ primary, secondary }: EntityCellProps) {
  return (
    <div className="min-w-0">
      <div className="truncate font-medium text-foreground">{primary}</div>
      {secondary ? <div className="mt-0.5 truncate text-xs text-muted-foreground">{secondary}</div> : null}
    </div>
  );
}
