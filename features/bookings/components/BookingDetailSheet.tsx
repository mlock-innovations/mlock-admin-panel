'use client';

import { Receipt, RefreshCw } from 'lucide-react';
import SlideOver from '@/components/overlay/SlideOver';
import { CountdownPill } from '@/components/shared/CountdownPill';
import ErrorBanner from '@/components/shared/ErrorBanner';
import IconTile from '@/components/shared/IconTile';
import { LifecycleTracePanel } from '@/components/shared/LifecycleTracePanel';
import StatusBadge from '@/components/shared/StatusBadge';
import ToneTag from '@/components/shared/ToneTag';
import { isDemoRecord } from '@/lib/demo';
import type { Tone } from '@/components/shared/tone';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useUrlTab } from '@/hooks/useUrlTab';
import { useCan } from '@/lib/use-can';
import { BOOKING_STATUS_VISUAL, CANCELLABLE_BOOKING_STATUSES } from '@/utils/constants';
import { formatShortId } from '@/utils/formatters';
import { readChoice } from '@/utils/url-state';
import { useBookingDetail } from '../hooks/useBookingDetail';
import { BookingOverrideActions } from './BookingOverrideActions';
import { BookingSummary } from './BookingSummary';
import { BookingTimeline } from './BookingTimeline';
import { CancelBookingSection } from './CancelBookingSection';
import { DoorOpenResolution } from './DoorOpenResolution';

interface BookingDetailSheetProps {
  bookingId: string;
  onClose: () => void;
  onActionSuccess: () => void;
}

const TAB_TRIGGER_CLASS = 'flex-none px-3';

// The tabs of the detail. The selected one is kept in the URL (?tab=...), so a refresh reopens it.
const DETAIL_TABS = ['timeline', 'activity', 'actions'] as const;

const VISUAL_TONE: Record<string, Tone> = {
  active: 'success',
  completed: 'info',
  cancelled: 'danger',
  pending: 'warning',
  inactive: 'neutral',
};

// The booking detail: a wide slide-over with the booking at a glance on the left and tabs on the right.
// The tab bar stays in place; only the content under it scrolls.
export function BookingDetailSheet({ bookingId, onClose, onActionSuccess }: BookingDetailSheetProps) {
  const { detail, loading, error, reload, actionLoading, actionError, cancel, forceComplete, forceUnlock, resolveDoorOpen, resolveResult, clearActionError } =
    useBookingDetail(bookingId);
  const [tab, setTab] = useUrlTab(DETAIL_TABS, 'timeline');
  const canOverride = useCan('bookings.override');

  const booking = detail?.booking ?? null;
  const events = detail?.events ?? [];
  const trace = detail?.lifecycleTrace ?? [];
  const visual = booking ? (BOOKING_STATUS_VISUAL[booking.status] ?? 'inactive') : 'inactive';
  const invoiceLabel = booking ? (booking.invoice_number ?? formatShortId(booking.id)) : 'Booking';

  const canCancel = canOverride && booking !== null && CANCELLABLE_BOOKING_STATUSES.includes(booking.status);
  const doorOpenVisible = canOverride && (resolveResult !== null || (booking?.status === 'active' && events.some((event) => event.event_type === 'checkout_requested')));
  const hasActions = canCancel || doorOpenVisible;

  function handleClose() {
    clearActionError();
    onClose();
  }

  async function handleCancel(reason: string): Promise<void> {
    const success = await cancel({ reason });
    if (success) {
      onActionSuccess();
      onClose();
    }
  }

  return (
    <SlideOver
      open
      onOpenChange={(open) => {
        if (!open) handleClose();
      }}
      size="wide"
      bare
      leading={booking ? <IconTile icon={Receipt} tone={VISUAL_TONE[visual] ?? 'neutral'} size={44} /> : undefined}
      title={invoiceLabel}
      subtitle={booking ? `${booking.station_name} \u00b7 Locker ${booking.locker_number}` : undefined}
      headerExtra={
        booking ? (
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={visual} label={booking.status} />
            {isDemoRecord(booking) ? <ToneTag tone="warning">Demo booking</ToneTag> : null}
            {booking.status === 'active' ? <CountdownPill scheduledStart={booking.scheduled_start} scheduledEnd={booking.scheduled_end} /> : null}
            <Button type="button" variant="outline" size="sm" className="ml-auto" onClick={reload} disabled={loading} aria-label="Refresh booking details">
              <RefreshCw aria-hidden="true" className={loading ? 'animate-spin' : undefined} />
              Refresh
            </Button>
          </div>
        ) : undefined
      }
    >
      {error ? (
        <div className="p-5">
          <ErrorBanner message={error} />
        </div>
      ) : !booking ? (
        <div className="space-y-4 p-5" aria-busy={loading}>
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
          <aside className="space-y-4 border-b border-border bg-muted/30 p-5 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
            <BookingSummary booking={booking} payments={detail?.payments ?? []} />
          </aside>
          <div className="flex min-h-0 flex-col lg:overflow-hidden">
            <Tabs
              value={tab}
              onValueChange={(value) => setTab(readChoice(value, DETAIL_TABS, 'timeline'))}
              className="flex min-h-0 flex-1 flex-col gap-0"
            >
              <div className="sticky top-0 z-10 bg-popover px-5 pt-5 lg:static">
                <TabsList variant="line" className="w-full justify-start border-b border-border">
                  <TabsTrigger value="timeline" className={TAB_TRIGGER_CLASS}>
                    Timeline ({events.length})
                  </TabsTrigger>
                  <TabsTrigger value="activity" className={TAB_TRIGGER_CLASS}>
                    Activity log ({trace.length})
                  </TabsTrigger>
                  <TabsTrigger value="actions" className={TAB_TRIGGER_CLASS}>
                    Actions
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="px-5 pb-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                <TabsContent value="timeline" className="pt-4">
                  <BookingTimeline events={events} />
                </TabsContent>

                <TabsContent value="activity" className="pt-4">
                  {trace.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No activity has been recorded for this booking yet.</p>
                  ) : (
                    <LifecycleTracePanel entries={trace} />
                  )}
                </TabsContent>

                <TabsContent value="actions" className="space-y-4 pt-4">
                  {!canOverride ? (
                    <p className="text-sm text-muted-foreground">Your role can view this booking but not change it.</p>
                  ) : hasActions ? null : (
                    <p className="text-sm text-muted-foreground">No actions are available for a {booking.status} booking.</p>
                  )}
                  {canCancel ? <CancelBookingSection bookingLabel={invoiceLabel} loading={actionLoading} error={actionError} onConfirm={(reason) => void handleCancel(reason)} /> : null}
                  {canOverride ? (
                    <>
                      <DoorOpenResolution
                        bookingStatus={booking.status}
                        events={events}
                        actionLoading={actionLoading}
                        actionError={actionError}
                        resolveResult={resolveResult}
                        onResolve={resolveDoorOpen}
                        onDone={onActionSuccess}
                        clearActionError={clearActionError}
                      />
                      <BookingOverrideActions
                        bookingId={bookingId}
                        bookingStatus={booking.status}
                        lockerId={booking.locker_id}
                        stationId={booking.station_id}
                        actionLoading={actionLoading}
                        actionError={actionError}
                        onForceComplete={forceComplete}
                        onForceUnlock={forceUnlock}
                        onActionSuccess={onActionSuccess}
                        clearActionError={clearActionError}
                      />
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
