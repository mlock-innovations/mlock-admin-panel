import { Shield, ShieldAlert, ShieldCheck, Users, type LucideIcon } from 'lucide-react';
import type { DataTableColumn } from '@/components/data-table/DataTable';
import RowViewButton from '@/components/data-table/RowViewButton';
import IconTile from '@/components/shared/IconTile';
import ToneTag from '@/components/shared/ToneTag';
import type { Tone } from '@/components/shared/tone';
import { formatDateOnly, formatTimeOnly } from '@/utils/formatters';
import { accessChips } from '../lib/role-chips';
import { isFullAccess, type CataloguedResource } from '../lib/role-editor';
import { roleTags } from '../lib/roles-overview';
import type { Role } from '../types/role.types';

// Amber for full access, blue for system roles, plain for the rest, so the dangerous ones stand out down the list.
export function roleIcon(role: Role): { icon: LucideIcon; tone: Tone } {
  if (isFullAccess(role.permissions)) return { icon: ShieldAlert, tone: 'warning' };
  if (role.is_system) return { icon: ShieldCheck, tone: 'info' };
  return { icon: Shield, tone: 'neutral' };
}

function AccessCell({ role, catalogue }: { role: Role; catalogue: readonly CataloguedResource[] }) {
  const { everything, chips, more } = accessChips(role.permissions, catalogue);
  if (everything) return <ToneTag tone="warning">Everything</ToneTag>;
  // The list of areas has not loaded yet, so say nothing rather than a wrong "No access".
  if (catalogue.length === 0) return <span className="text-muted-foreground">—</span>;
  if (chips.length === 0) return <span className="text-sm text-muted-foreground">No access</span>;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {chips.map((chip) => (
        <ToneTag key={chip.resource} tone={chip.level === 'change' ? 'info' : 'neutral'}>
          {chip.label} · {chip.level === 'change' ? 'Change' : 'View'}
        </ToneTag>
      ))}
      {more > 0 ? <span className="text-xs text-muted-foreground">+{more} more</span> : null}
    </div>
  );
}

/** The columns of the Roles table. `onOpen` runs when a row or its View button is pressed. */
export function buildRoleColumns(
  adminCounts: Readonly<Record<string, number>>,
  catalogue: readonly CataloguedResource[],
  onOpen: (role: Role) => void,
): DataTableColumn<Role>[] {
  return [
    {
      key: 'role',
      header: 'Role',
      className: 'py-3',
      render: (role) => {
        const { icon, tone } = roleIcon(role);
        return (
          <div className="flex min-w-0 items-center gap-3">
            <IconTile icon={icon} tone={tone} size={40} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[15px] font-semibold text-foreground">{role.name}</span>
                {roleTags(role)
                  .filter((tag) => tag.label !== 'Full access')
                  .map((tag) => (
                    <ToneTag key={tag.label} tone={tag.tone}>
                      {tag.label}
                    </ToneTag>
                  ))}
              </div>
              {role.description ? <div className="mt-1 max-w-md truncate text-[13px] text-muted-foreground">{role.description}</div> : null}
            </div>
          </div>
        );
      },
    },
    {
      key: 'access',
      header: 'Access',
      className: 'py-3',
      render: (role) => <AccessCell role={role} catalogue={catalogue} />,
    },
    {
      key: 'admins',
      header: 'Admins',
      className: 'py-3',
      render: (role) => {
        const count = adminCounts[role.id] ?? 0;
        return (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs font-medium tabular-nums ${count === 0 ? 'border-dashed text-muted-foreground' : 'text-foreground'}`}
          >
            <Users aria-hidden="true" className="size-3.5" />
            {count} {count === 1 ? 'admin' : 'admins'}
          </span>
        );
      },
    },
    {
      key: 'created',
      header: 'Created',
      className: 'py-3',
      render: (role) => (
        <div className="whitespace-nowrap text-xs">
          <div className="text-foreground">{formatDateOnly(role.created_at)}</div>
          <div className="mt-0.5 text-muted-foreground">{formatTimeOnly(role.created_at)}</div>
        </div>
      ),
    },
    {
      key: 'open',
      header: '',
      align: 'right',
      className: 'w-24 py-3 pr-4',
      render: (role) => <RowViewButton ariaLabel={`View ${role.name}`} onView={() => onOpen(role)} />,
    },
  ];
}
