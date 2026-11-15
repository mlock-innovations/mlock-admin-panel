'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Hourglass, IndianRupee, Tag, Ticket, Users, type LucideIcon } from 'lucide-react';
import DataTable, { type DataTableColumn } from '@/components/data-table/DataTable';
import TableCard from '@/components/data-table/TableCard';
import SlideOver from '@/components/overlay/SlideOver';
import EmptyState from '@/components/shared/EmptyState';
import EntityCell from '@/components/shared/EntityCell';
import ErrorBanner from '@/components/shared/ErrorBanner';
import IconTile from '@/components/shared/IconTile';
import StatStrip, { type StatItem } from '@/components/shared/StatStrip';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate, formatRupees } from '@/utils/formatters';
import { fetchCouponUsage } from '../api/coupons.api';
import {
  buildUsageStats,
  hasMoreUsage,
  isAtUserLimit,
  mergeUsageRows,
  usageUserDetail,
  usageUserName,
  userUseLabel,
  type UsageStatKey,
} from '../lib/coupon-usage';
import type { CouponUsageResponse, CouponUsageRow } from '../types/coupon.types';
import { CouponRulesCard } from './CouponRulesCard';

const PAGE_SIZE = 50;

const ICONS: Record<UsageStatKey, LucideIcon> = {
  uses: Ticket,
  uniqueUsers: Users,
  discountGiven: IndianRupee,
  usesLeft: Hourglass,
};

function buildColumns(perUserLimit: number): DataTableColumn<CouponUsageRow>[] {
  return [
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => <EntityCell primary={usageUserName(row)} secondary={usageUserDetail(row)} />,
    },
    {
      key: 'used',
      header: 'Used',
      render: (row) => {
        const atLimit = isAtUserLimit(row, perUserLimit);
        return (
          <div className="whitespace-nowrap">
            <div className={atLimit ? 'font-semibold tabular-nums text-[var(--c-warning)]' : 'font-semibold tabular-nums text-foreground'}>
              {userUseLabel(row, perUserLimit)}
            </div>
            {atLimit ? <div className="mt-0.5 text-xs text-[var(--c-warning)]">Limit reached</div> : null}
          </div>
        );
      },
    },
    {
      key: 'booking',
      header: 'Booking',
      render: (row) => (
        <div>
          <div className="font-mono text-xs text-foreground">{row.invoice_number}</div>
          <div className="mt-0.5 text-xs capitalize text-muted-foreground">{row.booking_status}</div>
        </div>
      ),
    },
    {
      key: 'discount',
      header: 'Discount',
      render: (row) => <span className="whitespace-nowrap font-semibold text-[var(--c-success)]">{formatRupees(row.discount_paise)}</span>,
    },
    {
      key: 'when',
      header: 'When',
      render: (row) => <span className="whitespace-nowrap text-sm text-muted-foreground">{formatDate(row.used_at)}</span>,
    },
  ];
}

interface CouponUsagePanelProps {
  couponId: string;
  code: string;
  onClose: () => void;
}

export function CouponUsagePanel({ couponId, code, onClose }: CouponUsagePanelProps) {
  const [data, setData] = useState<CouponUsageResponse | null>(null);
  const [rows, setRows] = useState<CouponUsageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  // When the panel opened. The coupon's status (active, expired...) is worked out as of this moment.
  const [now] = useState(() => new Date());

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    fetchCouponUsage(couponId, PAGE_SIZE, 0)
      .then((res) => {
        if (cancelled) return;
        setData(res);
        setRows(res.usages);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load coupon usage');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [couponId]);

  const loadMore = useCallback(async () => {
    setLoadingMore(true);
    setError('');
    try {
      const res = await fetchCouponUsage(couponId, PAGE_SIZE, rows.length);
      setData(res);
      setRows((previous) => mergeUsageRows(previous, res.usages));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load more');
    } finally {
      setLoadingMore(false);
    }
  }, [couponId, rows.length]);

  const perUserLimit = data?.coupon.max_uses_per_user ?? 1;
  const totalUses = data?.summary.total_uses ?? 0;
  const columns = useMemo(() => buildColumns(perUserLimit), [perUserLimit]);
  const items = useMemo<StatItem[]>(
    () =>
      data
        ? buildUsageStats(data).map((stat) => ({
            key: stat.key,
            label: stat.label,
            value: stat.value,
            caption: stat.caption,
            icon: ICONS[stat.key],
            tone: stat.tone,
          }))
        : [],
    [data],
  );

  return (
    <SlideOver
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={code}
      subtitle="Coupon usage"
      size="wide"
      leading={<IconTile icon={Tag} tone="info" size={44} />}
    >
      <div className="space-y-5">
        {error ? <ErrorBanner message={error} /> : null}

        {loading ? (
          <>
            <Skeleton className="h-[116px] w-full rounded-2xl" />
            <Skeleton className="h-40 w-full rounded-2xl" />
          </>
        ) : data ? (
          <>
            <CouponRulesCard coupon={data.coupon} now={now} />

            <StatStrip items={items} columns={4} />

            <TableCard>
              {rows.length === 0 ? (
                <EmptyState title="Nobody has used this coupon yet" description="Redemptions appear here once a booking with this code is paid." />
              ) : (
                <DataTable ariaLabel={`Redemptions of ${code}`} columns={columns} rows={rows} rowKey={(row) => row.id} />
              )}
            </TableCard>

            {hasMoreUsage(rows.length, totalUses) ? (
              <div className="flex justify-center">
                <Button type="button" variant="outline" onClick={() => void loadMore()} disabled={loadingMore}>
                  {loadingMore ? 'Loading…' : `Load more (${rows.length} of ${totalUses})`}
                </Button>
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </SlideOver>
  );
}
