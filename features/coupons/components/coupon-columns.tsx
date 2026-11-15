import type { DataTableColumn } from '@/components/data-table/DataTable';
import RowActionsMenu, { type RowAction } from '@/components/data-table/RowActionsMenu';
import MeterBar from '@/components/shared/MeterBar';
import ToneTag from '@/components/shared/ToneTag';
import { formatDateOnly, formatNumber, formatRupeesShort } from '@/utils/formatters';
import {
  COUPON_STATUS_LABEL,
  COUPON_STATUS_TONE,
  couponStatus,
  discountLabel,
  usageLabel,
  usagePercent,
  type CouponStatus,
} from '../lib/coupon-list';
import type { Coupon } from '../types/coupon.types';

interface CouponColumnOptions {
  /** The moment the list was loaded. States such as "expired" are worked out as of this time. */
  now: Date;
  deactivatingId: string | null;
  /** False hides the Deactivate action from admins who may not use it. */
  canDeactivate: boolean;
  onOpen: (coupon: Coupon) => void;
  onDeactivate: (coupon: Coupon) => void;
}

// A coupon can be switched off while it is still switched on, whether or not it has started or is used up.
const DEACTIVATABLE: readonly CouponStatus[] = ['active', 'scheduled', 'used_up'];

export function buildCouponColumns({ now, deactivatingId, canDeactivate, onOpen, onDeactivate }: CouponColumnOptions): DataTableColumn<Coupon>[] {
  return [
    {
      key: 'code',
      header: 'Code',
      render: (coupon) => (
        <div className="min-w-0">
          <div className="font-mono text-sm font-semibold tracking-wide text-foreground">{coupon.code}</div>
          {coupon.description ? <div className="mt-0.5 max-w-56 truncate text-xs text-muted-foreground">{coupon.description}</div> : null}
        </div>
      ),
    },
    {
      key: 'discount',
      header: 'Discount',
      render: (coupon) => <span className="whitespace-nowrap font-semibold text-[var(--c-success)]">{discountLabel(coupon)}</span>,
    },
    {
      key: 'minBooking',
      header: 'Min booking',
      render: (coupon) => (
        <span className="whitespace-nowrap text-muted-foreground">
          {coupon.min_booking_paise > 0 ? formatRupeesShort(coupon.min_booking_paise) : '—'}
        </span>
      ),
    },
    {
      key: 'uses',
      header: 'Uses',
      render: (coupon) => {
        const percent = usagePercent(coupon);
        return (
          <div>
            <div className="whitespace-nowrap tabular-nums text-foreground">{usageLabel(coupon)}</div>
            {percent !== null ? (
              <div className="mt-1.5">
                <MeterBar value={percent} label={`Uses of ${coupon.code}`} tone={percent >= 100 ? 'warning' : 'info'} />
              </div>
            ) : null}
          </div>
        );
      },
    },
    {
      key: 'customers',
      header: 'Customers',
      render: (coupon) => <span className="tabular-nums text-foreground">{formatNumber(coupon.unique_users)}</span>,
    },
    {
      key: 'given',
      header: 'Given',
      render: (coupon) => (
        <span className="whitespace-nowrap font-medium text-[var(--c-success)]">
          {coupon.total_discount_paise > 0 ? formatRupeesShort(coupon.total_discount_paise) : '—'}
        </span>
      ),
    },
    {
      key: 'perUser',
      header: 'Per user',
      render: (coupon) => (
        <span className="whitespace-nowrap text-muted-foreground">{coupon.max_uses_per_user === 1 ? 'Once' : `${coupon.max_uses_per_user}×`}</span>
      ),
    },
    {
      key: 'valid',
      header: 'Valid',
      render: (coupon) => (
        <div className="whitespace-nowrap text-xs">
          <div className="text-foreground">From {formatDateOnly(coupon.valid_from)}</div>
          <div className="mt-0.5 text-muted-foreground">{coupon.valid_until ? `Until ${formatDateOnly(coupon.valid_until)}` : 'No end date'}</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (coupon) => {
        const status = couponStatus(coupon, now);
        return <ToneTag tone={COUPON_STATUS_TONE[status]}>{COUPON_STATUS_LABEL[status]}</ToneTag>;
      },
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      className: 'w-16',
      render: (coupon) => {
        const actions: RowAction[] = [{ label: 'View usage', onSelect: () => onOpen(coupon) }];
        if (canDeactivate && DEACTIVATABLE.includes(couponStatus(coupon, now))) {
          actions.push({
            label: 'Deactivate',
            destructive: true,
            disabled: deactivatingId === coupon.id,
            onSelect: () => onDeactivate(coupon),
          });
        }
        return <RowActionsMenu ariaLabel={`Actions for coupon ${coupon.code}`} actions={actions} />;
      },
    },
  ];
}
