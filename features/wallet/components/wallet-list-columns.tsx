import type { DataTableColumn } from '@/components/data-table/DataTable';
import RowViewButton from '@/components/data-table/RowViewButton';
import MeterBar from '@/components/shared/MeterBar';
import StatusBadge from '@/components/shared/StatusBadge';
import ToneTag from '@/components/shared/ToneTag';
import { isDemoRecord } from '@/lib/demo';
import { percentOf } from '@/lib/percent';
import { cn } from '@/lib/utils';
import { formatRupees } from '@/utils/formatters';
import { hasUserName, hasUserPhone, userDisplayName, userInitials } from '../../users/lib/user-display';
import type { User } from '../../users/types/user.types';
import { WALLET_CAP_PAISE } from '../lib/wallet-overview';

// The columns of the customer list on the Wallet page.
export function buildWalletListColumns(onOpen: (user: User) => void): DataTableColumn<User>[] {
  return [
    {
      key: 'customer',
      header: 'Customer',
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
                {isDemoRecord(user) ? <ToneTag tone="warning">Demo</ToneTag> : null}
              </div>
              <div className="truncate text-xs text-muted-foreground">{user.email ? user.email : 'No email'}</div>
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
          <span className="whitespace-nowrap font-mono text-xs text-foreground">{user.phone_number}</span>
        ) : (
          <span className="text-xs text-muted-foreground">No phone</span>
        ),
    },
    {
      key: 'balance',
      header: 'Wallet balance',
      render: (user) => {
        const percent = percentOf(user.wallet_balance_paise, WALLET_CAP_PAISE);
        return (
          <div>
            <div className="whitespace-nowrap font-semibold tabular-nums text-foreground">{formatRupees(user.wallet_balance_paise)}</div>
            <div className="mt-1.5">
              <MeterBar
                value={percent}
                label={`Wallet balance of ${userDisplayName(user.full_name)} against the ${formatRupees(WALLET_CAP_PAISE)} limit`}
                tone={percent >= 100 ? 'warning' : 'info'}
                width={96}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: 'bookings',
      header: 'Bookings',
      render: (user) => <span className="tabular-nums text-foreground">{user.total_bookings}</span>,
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
      render: (user) => <RowViewButton ariaLabel={`View wallet of ${userDisplayName(user.full_name)}`} onView={() => onOpen(user)} />,
    },
  ];
}
