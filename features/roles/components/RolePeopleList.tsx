import EmptyState from '@/components/shared/EmptyState';
import ToneTag from '@/components/shared/ToneTag';
import { formatRelativeTime } from '@/utils/formatters';
import { adminStatus, initialsOf } from '../lib/role-detail';
import type { AdminUser } from '../types/role.types';

interface RolePeopleListProps {
  admins: readonly AdminUser[];
}

// The admins who have this role. Read-only: changing who has which role happens on the Admin users tab.
export function RolePeopleList({ admins }: RolePeopleListProps) {
  if (admins.length === 0) {
    return <EmptyState title="No admins on this role" description="Admins you give this role appear here." />;
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
      {admins.map((admin) => {
        const status = adminStatus(admin.status);
        return (
          <li key={admin.id} className="flex items-center gap-3 px-4 py-3">
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold text-foreground">
              {initialsOf(admin.name)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-foreground">{admin.name}</div>
              <div className="truncate text-xs text-muted-foreground">{admin.email}</div>
            </div>
            <div className="hidden text-right text-xs text-muted-foreground sm:block">
              {admin.last_login_at ? `Signed in ${formatRelativeTime(admin.last_login_at)}` : 'Never signed in'}
            </div>
            {admin.mfa_enabled ? null : <ToneTag tone="warning">No authenticator</ToneTag>}
            <ToneTag tone={status.tone}>{status.label}</ToneTag>
          </li>
        );
      })}
    </ul>
  );
}
