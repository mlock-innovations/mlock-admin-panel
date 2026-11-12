'use client';

import { RefreshCw, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import SlideOver from '@/components/overlay/SlideOver';
import ErrorBanner from '@/components/shared/ErrorBanner';
import IconTile from '@/components/shared/IconTile';
import StatusBadge from '@/components/shared/StatusBadge';
import ToneTag from '@/components/shared/ToneTag';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useUrlTab } from '@/hooks/useUrlTab';
import { isDemoRecord } from '@/lib/demo';
import { readChoice } from '@/utils/url-state';
import { useUserDetail } from '../../users/hooks/useUserDetail';
import { userDisplayName, userPhoneLabel } from '../../users/lib/user-display';
import { useWalletDues } from '../hooks/useWalletDues';
import { useWalletLedger } from '../hooks/useWalletLedger';
import { walletOwnerDetail, walletOwnerName } from '../lib/wallet-overview';
import { buildWalletTabLabels, pendingDueCount, WALLET_TABS } from '../lib/wallet-tabs';
import { OutstandingChargesCard } from './OutstandingChargesCard';
import { WalletActionsTab } from './WalletActionsTab';
import { WalletSummaryPanel } from './WalletSummaryPanel';
import { WalletTransactionsTab } from './WalletTransactionsTab';

interface WalletDetailSheetProps {
  userId: string;
  onClose: () => void;
  /** Called after the balance changed (credit or deduction), so the list and its summary cards refresh. */
  onWalletChanged: () => void;
}

const TAB_TRIGGER_CLASS = 'flex-none px-3';

// The wallet detail: a wide slide-over with the balance and customer at a glance on the left and tabs on the right.
// The tab bar stays in place; only the content under it scrolls. Mounted with key={userId} by the page.
export function WalletDetailSheet({ userId, onClose, onWalletChanged }: WalletDetailSheetProps) {
  const { detail, loading, error, reload } = useUserDetail(userId);
  const ledger = useWalletLedger();
  const dues = useWalletDues(userId);
  const [tab, setTab] = useUrlTab(WALLET_TABS, 'transactions');
  const [notice, setNotice] = useState('');

  const { lookup } = ledger;
  useEffect(() => {
    void lookup(userId);
  }, [lookup, userId]);

  const user = detail?.user ?? null;
  const name = user ? userDisplayName(user.full_name) : 'Wallet';
  const labels = buildWalletTabLabels({
    transactionTotal: ledger.data?.total ?? null,
    pendingCount: pendingDueCount(dues.data),
  });

  // Prefer the freshly loaded ledger wallet for the figures the Deduct dialog shows.
  const ledgerWallet = ledger.data?.wallet ?? null;
  const balancePaise = ledgerWallet?.balance_paise ?? detail?.wallet?.balance_paise ?? 0;
  const isLocked = ledgerWallet?.is_locked ?? detail?.wallet?.is_locked ?? false;

  function refreshAll() {
    void reload();
    void ledger.reload();
    void dues.reload();
  }

  function handleCredited() {
    refreshAll();
    onWalletChanged();
  }

  async function handleDeducted(message: string): Promise<void> {
    setNotice(message);
    await ledger.reload();
    void reload();
    void dues.reload();
    onWalletChanged();
  }

  const refreshing = loading || ledger.loading;

  return (
    <SlideOver
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="wide"
      bare
      leading={<IconTile icon={Wallet} tone={user && !user.is_active ? 'danger' : 'success'} size={44} />}
      title={name}
      subtitle={user ? userPhoneLabel(user.phone_number) : 'Balance, transactions and outstanding charges'}
      headerExtra={
        user ? (
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={user.is_active ? 'active' : 'inactive'} label={user.is_active ? 'active' : 'suspended'} />
            {isDemoRecord(user) ? <ToneTag tone="warning">Demo account</ToneTag> : null}
            <Button type="button" variant="outline" size="sm" className="ml-auto" onClick={refreshAll} disabled={refreshing} aria-label="Refresh wallet details">
              <RefreshCw aria-hidden="true" className={refreshing ? 'animate-spin' : undefined} />
              Refresh
            </Button>
          </div>
        ) : undefined
      }
    >
      {error && !detail ? (
        <div className="p-5">
          <ErrorBanner message={error} />
        </div>
      ) : !detail ? (
        <div className="space-y-4 p-5" aria-busy={loading}>
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
          <aside className="space-y-4 border-b border-border bg-muted/30 p-5 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
            <WalletSummaryPanel detail={detail} pendingTotalPaise={dues.data === null ? null : dues.pendingTotalPaise} />
          </aside>
          <div className="flex min-h-0 flex-col lg:overflow-hidden">
            {error ? (
              <div className="px-5 pt-5">
                <ErrorBanner message={error} />
              </div>
            ) : null}
            {notice ? (
              <p role="status" className="mx-5 mt-5 rounded-xl border border-border bg-card px-4 py-3 text-sm text-[var(--c-success)]">
                {notice}
              </p>
            ) : null}
            <Tabs value={tab} onValueChange={(value) => setTab(readChoice(value, WALLET_TABS, 'transactions'))} className="flex min-h-0 flex-1 flex-col gap-0">
              <div className="sticky top-0 z-10 bg-popover px-5 pt-5 lg:static">
                <TabsList variant="line" className="w-full justify-start border-b border-border">
                  <TabsTrigger value="transactions" className={TAB_TRIGGER_CLASS}>
                    {labels.transactions}
                  </TabsTrigger>
                  <TabsTrigger value="charges" className={TAB_TRIGGER_CLASS}>
                    {labels.charges}
                  </TabsTrigger>
                  <TabsTrigger value="actions" className={TAB_TRIGGER_CLASS}>
                    {labels.actions}
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="px-5 pb-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                <TabsContent value="transactions" className="pt-4">
                  <WalletTransactionsTab userId={userId} ledger={ledger} />
                </TabsContent>

                <TabsContent value="charges" className="pt-4">
                  <OutstandingChargesCard data={dues.data} loading={dues.loading} error={dues.error} onReload={dues.reload} />
                </TabsContent>

                <TabsContent value="actions" className="pt-4">
                  <WalletActionsTab
                    userId={userId}
                    hasWallet={detail.wallet !== null}
                    userName={ledgerWallet ? walletOwnerName(ledgerWallet.user_name) : name}
                    userPhone={walletOwnerDetail(ledgerWallet?.user_phone ?? detail.user.phone_number, userId)}
                    balancePaise={balancePaise}
                    isLocked={isLocked}
                    onDeductOpen={() => setNotice('')}
                    onCredited={handleCredited}
                    onDeducted={handleDeducted}
                  />
                </TabsContent>
              </div>
            </Tabs>
          </div>
        </div>
      )}
    </SlideOver>
  );
}
