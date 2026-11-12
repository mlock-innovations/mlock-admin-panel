import { ShieldAlert } from 'lucide-react';
import IconTile from '@/components/shared/IconTile';
import ToneTag from '@/components/shared/ToneTag';
import { cn } from '@/lib/utils';
import { accessRows } from '../lib/role-detail';
import { isFullAccess, type CataloguedResource, type RolePermissions } from '../lib/role-editor';

interface RoleAccessListProps {
  permissions: RolePermissions;
  catalogue: readonly CataloguedResource[];
}

// Every area of the panel and what this role may do there. Areas the role cannot reach are dimmed, not hidden,
// so you can see what is missing as well as what is granted.
export function RoleAccessList({ permissions, catalogue }: RoleAccessListProps) {
  const full = isFullAccess(permissions);

  if (catalogue.length === 0 && !full) {
    return <p className="text-sm text-muted-foreground">The list of areas could not be loaded, so this role&apos;s access cannot be shown. Reload the page to try again.</p>;
  }

  const rows = accessRows(permissions, catalogue);

  return (
    <div className="space-y-4">
      {full ? (
        <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
          <IconTile icon={ShieldAlert} tone="warning" size={36} />
          <div>
            <p className="text-sm font-semibold text-foreground">Full access</p>
            <p className="mt-0.5 text-xs text-muted-foreground">This role can do everything in the panel, including areas added later.</p>
          </div>
        </div>
      ) : null}

      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
        {rows.map((row) => {
          const extrasOn = row.extras.filter((extra) => extra.on).map((extra) => extra.label);
          return (
            <li key={row.resource} className={cn('flex items-center justify-between gap-4 px-4 py-3', row.level === 'none' && 'opacity-60')}>
              <div className="min-w-0">
                <div className="text-sm font-medium text-foreground">{row.label}</div>
                {extrasOn.length > 0 ? <div className="mt-0.5 text-xs text-muted-foreground">Also: {extrasOn.join(', ')}</div> : null}
              </div>
              {row.level === 'change' ? (
                <ToneTag tone="info">View and change</ToneTag>
              ) : row.level === 'view' ? (
                <ToneTag tone="neutral">View only</ToneTag>
              ) : (
                <span className="text-xs text-muted-foreground">Not shown</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
