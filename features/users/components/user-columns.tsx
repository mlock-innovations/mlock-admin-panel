import type { DataTableColumn } from '@/components/data-table/DataTable';
import RowViewButton from '@/components/data-table/RowViewButton';
import StatusBadge from '@/components/shared/StatusBadge';
import ToneTag from '@/components/shared/ToneTag';
import { TONE_COLOR } from '@/components/shared/tone';
import { cn } from '@/lib/utils';
import { formatDateOnly, formatRupees } from '@/utils/formatters';
import { hasUserName, hasUserPhone, isDeletionPending, isDemoUser, relativeAgo, userDisplayName, userInitials } from '../lib/user-display';
import type { User } from '../types/user.types';

function lastActiveLabel(user: User, now: Date): string {
  const ago = relativeAgo(user.last_active_at, now);
  if (ago !== null) return ago;
  return user.last_active_at ? formatDateOnly(user.last_active_at) : '—';
}

/**
 * Columns for the Users table. `now` is the moment the list was loaded, used
 * for the "Last active" wording, so this function stays free of clock reads.
 */
export function buildUserColumns(onOpen: (user: User) => void, now: Date): DataTableColumn<User>[] {
  return [
    {
      key: 'user',
      header: 'User',
      render: (user) => {
        const named = hasUserName(user.full_name);
        return (
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary"
            >
              {userInitials(user.full_name)}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className={cn('truncate text-sm font-medium', named ? 'text-foreground' : 'text-muted-foreground')}>
                  {userDisplayName(user.full_name)}
                </span>
                {isDemoUser(user) ? <ToneTag tone="warning">Demo</ToneTag> : null}
                {isDeletionPending(user) ? <ToneTag tone="danger">Deletion pending</ToneTag> : null}
              </div>
              <div className="truncate text-xs text-muted-foreground">
                {user.email ? `${user.email}${user.email_verified_at ? ' ✓' : ''}` : 'No email'}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (user) =>
        hasUserPhone(user.phone_number) ? (
          <span className="whitespace-nowrap font-mono text-xs text-foreground">
            {user.phone_number}
            {user.is_phone_verified ? (
              <span className="ml-1.5" style={{ color: TONE_COLOR.success }} role="img" aria-label="Verified">
                ✓
              </span>
            ) : null}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">No phone</span>
        ),
    },
    {
      key: 'wallet',
      header: 'Wallet',
      render: (user) => <span className="whitespace-nowrap font-medium text-foreground">{formatRupees(user.wallet_balance_paise)}</span>,
    },
    {
      key: 'bookings',
      header: 'Bookings',
      render: (user) => <span className="tabular-nums text-foreground">{user.total_bookings}</span>,
    },
    {
      key: 'joined',
      header: 'Joined',
      render: (user) => <span className="whitespace-nowrap text-muted-foreground">{formatDateOnly(user.created_at)}</span>,
    },
    {
      key: 'lastActive',
      header: 'Last active',
      render: (user) => <span className="whitespace-nowrap text-muted-foreground">{lastActiveLabel(user, now)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (user) => <StatusBadge status={user.is_active ? 'active' : 'inactive'} label={user.is_active ? 'active' : 'suspended'} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      className: 'w-24',
      render: (user) => <RowViewButton ariaLabel={`View ${userDisplayName(user.full_name)}`} onView={() => onOpen(user)} />,
    },
  ];
}
