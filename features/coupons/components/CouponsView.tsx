'use client';

import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import DataTable from '@/components/data-table/DataTable';
import TableCard from '@/components/data-table/TableCard';
import PageContainer from '@/components/layout/PageContainer';
import EmptyState from '@/components/shared/EmptyState';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useUrlSelection } from '@/hooks/useUrlSelection';
import { useCan } from '@/lib/use-can';
import { useCouponList } from '../hooks/useCouponList';
import { buildCouponChips, countByStatus, filterCoupons, type CouponStatusFilter } from '../lib/coupon-list';
import type { Coupon } from '../types/coupon.types';
import { buildCouponColumns } from './coupon-columns';
import { CouponsFilterBar } from './CouponsFilterBar';
import { CouponsSummaryCards } from './CouponsSummaryCards';
import { CouponUsagePanel } from './CouponUsagePanel';
import { CreateCouponPanel } from './CreateCouponPanel';
import { DeactivateCouponDialog } from './DeactivateCouponDialog';

export function CouponsView() {
  const { coupons, now, loading, error, actionError, clearActionError, deactivatingId, deactivate, refresh } = useCouponList();
  const { selectedId, select, clear } = useUrlSelection();
  const canCreateCoupon = useCan('coupons.create');
  const canDeactivateCoupon = useCan('coupons.deactivate');
  const [status, setStatus] = useState<CouponStatusFilter>('');
  const [query, setQuery] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [toDeactivate, setToDeactivate] = useState<Coupon | null>(null);

  const chips = useMemo(() => buildCouponChips(countByStatus(coupons, now)), [coupons, now]);
  const visible = useMemo(() => filterCoupons(coupons, { status, query }, now), [coupons, status, query, now]);
  const selected = selectedId ? coupons.find((coupon) => coupon.id === selectedId) : undefined;

  const columns = useMemo(
    () =>
      buildCouponColumns({
        now,
        deactivatingId,
        canDeactivate: canDeactivateCoupon,
        onOpen: (coupon) => select(coupon.id),
        onDeactivate: (coupon) => {
          clearActionError();
          setToDeactivate(coupon);
        },
      }),
    [now, deactivatingId, canDeactivateCoupon, select, clearActionError],
  );

  function clearFilters() {
    setStatus('');
    setQuery('');
  }

  function closeDeactivate() {
    clearActionError();
    setToDeactivate(null);
  }

  async function confirmDeactivate() {
    if (!toDeactivate) return;
    const done = await deactivate(toDeactivate.id);
    if (done) setToDeactivate(null);
  }

  // The first load failed, so there is nothing to show yet.
  if (error !== '' && coupons.length === 0) {
    return (
      <PageContainer>
        <h1 className="sr-only">Coupons</h1>
        <ErrorBanner message={error} />
        <Button type="button" variant="outline" size="sm" onClick={() => void refresh()}>
          Try again
        </Button>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <h1 className="sr-only">Coupons</h1>

      {error ? <ErrorBanner message={error} /> : null}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Select a coupon to see who has used it and how often.</p>
        {canCreateCoupon ? (
          <Button type="button" onClick={() => setShowCreate(true)}>
            <Plus aria-hidden="true" />
            Create coupon
          </Button>
        ) : null}
      </div>

      <CouponsSummaryCards coupons={coupons} now={now} loading={loading} />

      <TableCard>
        <CouponsFilterBar chips={chips} status={status} query={query} onStatusChange={setStatus} onQueryChange={setQuery} onClear={clearFilters} />

        {loading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-12 w-full" />
            ))}
          </div>
        ) : coupons.length === 0 ? (
          <EmptyState title="No coupons yet" description="Create your first discount code to get started." />
        ) : visible.length === 0 ? (
          <EmptyState title="No coupons match" description="Try a different status or search." />
        ) : (
          <DataTable
            ariaLabel="Coupons"
            columns={columns}
            rows={visible}
            rowKey={(coupon) => coupon.id}
            selectedKey={selectedId}
            onRowClick={(coupon) => select(coupon.id)}
          />
        )}
      </TableCard>

      {showCreate ? <CreateCouponPanel onClose={() => setShowCreate(false)} onCreated={refresh} /> : null}
      {selected ? <CouponUsagePanel couponId={selected.id} code={selected.code} onClose={clear} /> : null}

      <DeactivateCouponDialog
        coupon={toDeactivate}
        deactivating={deactivatingId !== null}
        error={actionError}
        onCancel={closeDeactivate}
        onConfirm={() => void confirmDeactivate()}
      />
    </PageContainer>
  );
}
