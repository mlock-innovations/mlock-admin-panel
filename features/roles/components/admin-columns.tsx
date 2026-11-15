import type { DataTableColumn } from '@/components/data-table/DataTable';
import RowViewButton from '@/components/data-table/RowViewButton';
import ToneTag from '@/components/shared/ToneTag';
import type { Tone } from '@/components/shared/tone';
import { formatDateOnly } from '@/utils/formatters';
import { isLocked } from '../lib/admin-people';
import { lastSignInLabel } from '../lib/admin-sign-in';
import { adminStatus, initialsOf } from '../lib/role-detail';
import { isFullAccess } from '../lib/role-editor';
import type { AdminUser, Role } from '../types/role.types';

/** Amber for full access, blue for system roles, plain for the rest. An unknown role is shown plainly. */
export function roleTone(role: Role | undefined): Tone {
  if (role === undefined) return 'neutral';
  if (isFullAccess(role.permissions)) return 'warning';
  return role.is_system ? 'info' : 'neutral';
}

/** The columns of the Admin users table. `onOpen` runs when a row or its View button is pressed. */
export function buildAdminColumns(roles: readonly Role[], onOpen: (person: AdminUser) => void): DataTableColumn<AdminUser>[] {
  return [
    {
      key: 'admin',
      header: 'Admin',
      className: 'py-3',
      render: (person) => (
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold text-foreground">
            {initialsOf(person.name)}
          </span>
          <div className="min-w-0">
            <div className="truncate text-[15px] font-semibold text-foreground">{person.name}</div>
            <div className="mt-0.5 max-w-xs truncate text-[13px] text-muted-foreground">{person.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      className: 'py-3',
      render: (person) => <ToneTag tone={roleTone(roles.find((role) => role.id === person.role_id))}>{person.role_name}</ToneTag>,
    },
    {
      key: 'status',
      header: 'Status',
      className: 'py-3',
      render: (person) => {
        if (person.status === 'active' && isLocked(person, new Date())) return <ToneTag tone="danger">Locked</ToneTag>;
        const status = adminStatus(person.status);
        return <ToneTag tone={status.tone}>{status.label}</ToneTag>;
      },
    },
    {
      key: 'authenticator',
      header: 'Authenticator',
      className: 'py-3',
      render: (person) => (person.mfa_enabled ? <ToneTag tone="success">On</ToneTag> : <ToneTag tone="warning">Not set up</ToneTag>),
    },
    {
      key: 'signin',
      header: 'Last sign-in',
      className: 'py-3',
      render: (person) =>
        person.last_login_at === null ? (
          <span className="text-xs text-muted-foreground">Never</span>
        ) : (
          <div className="whitespace-nowrap text-xs">
            <div className="text-foreground">{lastSignInLabel(person.last_login_at, new Date())}</div>
            <div className="mt-0.5 text-muted-foreground">{formatDateOnly(person.last_login_at)}</div>
          </div>
        ),
    },
    {
      key: 'open',
      header: '',
      align: 'right',
      className: 'w-24 py-3 pr-4',
      render: (person) => <RowViewButton ariaLabel={`View ${person.name}`} onView={() => onOpen(person)} />,
    },
  ];
}
