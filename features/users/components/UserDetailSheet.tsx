'use client';

import { RefreshCw, UserRound } from 'lucide-react';
import { useState } from 'react';
import SlideOver from '@/components/overlay/SlideOver';
import ErrorBanner from '@/components/shared/ErrorBanner';
import IconTile from '@/components/shared/IconTile';
import StatusBadge from '@/components/shared/StatusBadge';
import ToneTag from '@/components/shared/ToneTag';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useUrlTab } from '@/hooks/useUrlTab';
import { useCan } from '@/lib/use-can';
import { readChoice } from '@/utils/url-state';
import { useUserDetail } from '../hooks/useUserDetail';
import { isDeletionPending, isDemoUser, userDisplayName, userPhoneLabel } from '../lib/user-display';
import type { ResetStoragePinResult } from '../types/user.types';
import { UserActivityTab } from './UserActivityTab';
import { UserBookingsTab } from './UserBookingsTab';
import { UserCouponsCard } from './UserCouponsCard';
import { UserCreditSection } from './UserCreditSection';
import { UserDeletionSection } from './UserDeletionSection';
import { UserPinResetSection } from './UserPinResetSection';
import { UserStatusSection } from './UserStatusSection';
import { UserSummary } from './UserSummary';

interface UserDetailSheetProps {
  userId: string;
  onClose: () => void;
  /** Called after something changed (status, wallet), so the list and its summary cards refresh. */
  onStatusChanged: () => void;
}

const TAB_TRIGGER_CLASS = 'flex-none px-3';

// The tabs of the detail. The selected one is kept in the URL (?tab=...), so a refresh reopens it.
const DETAIL_TABS = ['bookings', 'activity', 'actions'] as const;

// The user detail: a wide slide-over with the customer at a glance on the left and tabs on the right.
// The tab bar stays in place; only the content under it scrolls.
export function UserDetailSheet({ userId, onClose, onStatusChanged }: UserDetailSheetProps) {
  const { detail, loading, error, reload, actionLoading, actionError, suspend, reactivate, resetPin, restoreDeletion, clearActionError } = useUserDetail(userId);
  const canChangeUser = useCan('users.change');
  const canAdjustWallet = useCan('wallet.adjust');
  const [tab, setTab] = useUrlTab(DETAIL_TABS, 'bookings');
  // The temporary PIN is held here, not in the Actions tab, so switching tabs does not lose it. Closing the sheet clears it.
  const [pinResult, setPinResult] = useState<ResetStoragePinResult | null>(null);

  const user = detail?.user ?? null;
  const name = user ? userDisplayName(user.full_name) : 'User';

  function handleClose() {
    clearActionError();
    setPinResult(null);
    onClose();
  }

  async function handleSuspend(reason: string): Promise<boolean> {
    const success = await suspend(reason);
    if (success) onStatusChanged();
    return success;
  }

  async function handleReactivate(): Promise<boolean> {
    const success = await reactivate();
    if (success) onStatusChanged();
    return success;
  }

  async function handleRestoreDeletion(reason: string): Promise<boolean> {
    const success = await restoreDeletion(reason);
    if (success) onStatusChanged();
    return success;
  }

  function handleCredited() {
    void reload();
    onStatusChanged();
  }

  return (
    <SlideOver
      open
      onOpenChange={(open) => {
        if (!open) handleClose();
      }}
      size="wide"
      bare
      leading={user ? <IconTile icon={UserRound} tone={user.is_active ? 'success' : 'danger'} size={44} /> : undefined}
      title={name}
      subtitle={user ? userPhoneLabel(user.phone_number) : undefined}
      headerExtra={
        user ? (
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={user.is_active ? 'active' : 'inactive'} label={user.is_active ? 'active' : 'suspended'} />
            {isDemoUser(user) ? <ToneTag tone="warning">Demo account</ToneTag> : null}
            {isDeletionPending(user) ? <ToneTag tone="danger">Deletion pending</ToneTag> : null}
            <Button type="button" variant="outline" size="sm" className="ml-auto" onClick={() => void reload()} disabled={loading} aria-label="Refresh user details">
              <RefreshCw aria-hidden="true" className={loading ? 'animate-spin' : undefined} />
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
            <UserSummary detail={detail} />
          </aside>
          <div className="flex min-h-0 flex-col lg:overflow-hidden">
            {error ? (
              <div className="px-5 pt-5">
                <ErrorBanner message={error} />
              </div>
            ) : null}
            <Tabs value={tab} onValueChange={(value) => setTab(readChoice(value, DETAIL_TABS, 'bookings'))} className="flex min-h-0 flex-1 flex-col gap-0">
              <div className="sticky top-0 z-10 bg-popover px-5 pt-5 lg:static">
                <TabsList variant="line" className="w-full justify-start border-b border-border">
                  <TabsTrigger value="bookings" className={TAB_TRIGGER_CLASS}>
                    Bookings ({detail.recentBookings.length})
                  </TabsTrigger>
                  <TabsTrigger value="activity" className={TAB_TRIGGER_CLASS}>
                    Activity
                  </TabsTrigger>
                  <TabsTrigger value="actions" className={TAB_TRIGGER_CLASS}>
                    Actions
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="px-5 pb-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                <TabsContent value="bookings" className="pt-4">
                  <UserBookingsTab bookings={detail.recentBookings} />
                </TabsContent>

                <TabsContent value="activity" className="space-y-4 pt-4">
                  <UserCouponsCard userId={userId} />
                  <UserActivityTab userId={userId} />
                </TabsContent>

                <TabsContent value="actions" className="space-y-4 pt-4">
                  {!canChangeUser && !canAdjustWallet ? (
                    <p className="text-sm text-muted-foreground">Your role can view this customer but not change anything.</p>
                  ) : null}
                  {canAdjustWallet ? <UserCreditSection userId={userId} onCredited={handleCredited} /> : null}
                  {canChangeUser ? (
                    <>
                      {detail.user.deletion_scheduled_for ? (
                        <UserDeletionSection
                          scheduledFor={detail.user.deletion_scheduled_for}
                          userLabel={name}
                          loading={actionLoading}
                          error={actionError}
                          clearError={clearActionError}
                          onRestore={handleRestoreDeletion}
                        />
                      ) : null}
                      <UserPinResetSection
                        pinResult={pinResult}
                        onPinResultChange={setPinResult}
                        resetPin={resetPin}
                        loading={actionLoading}
                        error={actionError}
                        clearError={clearActionError}
                      />
                      {isDemoUser(detail.user) ? (
                        <section aria-label="Demo account" className="rounded-2xl border bg-card p-4 shadow-xs">
                          <h3 className="text-sm font-semibold">Demo account</h3>
                          <p className="mt-2 text-sm text-muted-foreground">
                            This is the account used for app store review. It cannot be suspended, and its name, email and avatar are locked.
                          </p>
                        </section>
                      ) : (
                        <UserStatusSection
                          isActive={detail.user.is_active}
                          userLabel={name}
                          loading={actionLoading}
                          error={actionError}
                          clearError={clearActionError}
                          onSuspend={handleSuspend}
                          onReactivate={handleReactivate}
                        />
                      )}
                    </>
                  ) : null}
                </TabsContent>
              </div>
            </Tabs>
          </div>
        </div>
      )}
    </SlideOver>
  );
}
