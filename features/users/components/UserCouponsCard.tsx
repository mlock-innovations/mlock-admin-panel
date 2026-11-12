'use client';

import SectionCard from '@/components/shared/SectionCard';
import { TONE_TEXT } from '@/components/shared/tone';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate, formatRupees } from '@/utils/formatters';
import { useUserCoupons } from '../hooks/useUserCoupons';

// The coupons this customer has used, newest first as the server returns them.
export function UserCouponsCard({ userId }: { userId: string }) {
  const { data, loading, error } = useUserCoupons(userId);

  const summary =
    data && data.summary.total_redemptions > 0 ? (
      <span className="text-xs text-muted-foreground">
        {data.summary.total_redemptions} {data.summary.total_redemptions === 1 ? 'use' : 'uses'} {'\u00b7'} saved{' '}
        <span className="font-semibold" style={{ color: TONE_TEXT.success }}>
          {formatRupees(data.summary.total_saved_paise)}
        </span>
      </span>
    ) : null;

  return (
    <SectionCard title="Coupons used" action={summary}>
      {loading ? (
        <Skeleton className="h-16 w-full" />
      ) : error ? (
        <p className="text-sm text-muted-foreground">{error}</p>
      ) : !data || data.usages.length === 0 ? (
        <p className="text-sm text-muted-foreground">No coupons used yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {data.usages.map((usage) => {
            const atLimit = usage.times_used >= usage.max_uses_per_user;
            return (
              <li key={usage.id} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                <span className="min-w-0">
                  <span className="block font-mono text-sm font-bold tracking-wide text-foreground">{usage.code}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    <span className="font-mono">{usage.invoice_number}</span> {'\u00b7'} {formatDate(usage.used_at)}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-sm font-semibold tabular-nums" style={{ color: TONE_TEXT.success }}>
                    {formatRupees(usage.discount_paise)}
                  </span>
                  <span className="mt-0.5 block text-xs" style={atLimit ? { color: TONE_TEXT.warning } : undefined}>
                    <span className={atLimit ? undefined : 'text-muted-foreground'}>
                      used {usage.times_used} / {usage.max_uses_per_user}
                      {atLimit ? ' \u00b7 limit reached' : ''}
                    </span>
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}
