'use client';

import { useState } from 'react';
import { Lock, RefreshCw } from 'lucide-react';
import SlideOver from '@/components/overlay/SlideOver';
import { CountdownPill } from '@/components/shared/CountdownPill';
import EmptyState from '@/components/shared/EmptyState';
import EntityLink from '@/components/shared/EntityLink';
import ErrorBanner from '@/components/shared/ErrorBanner';
import IconTile from '@/components/shared/IconTile';
import SectionCard from '@/components/shared/SectionCard';
import StackedDetails from '@/components/shared/StackedDetails';
import StatusBadge from '@/components/shared/StatusBadge';
import ToneTag from '@/components/shared/ToneTag';
import { TONE_TEXT } from '@/components/shared/tone';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BOOKING_STATUS_VISUAL } from '@/utils/constants';
import { bookingDetailHref, stationDetailHref, userDetailHref } from '@/utils/entity-links';
import { formatDate, formatRupees, formatShortId } from '@/utils/formatters';
import { readChoice } from '@/utils/url-state';
import { LOCKER_BOOKINGS_PAGE_SIZE, useLockerBookings } from '../hooks/useLockerBookings';
import { useCan } from '@/lib/use-can';
import { useLockerDetail } from '../hooks/useLockerDetail';
import { alertSeverityTone, alertStatusTone, commandStatusTone, customerInitials, humanise, lockerAvailabilityNote, openAlertCount } from '../lib/locker-detail';
import { capitalise, dimensionsLabel, doorLabel, doorTone, lockerStatusTone, positionLabel, sizeLabel } from '../lib/locker-display';
import type { LockerPatch } from '../lib/locker-form';
import { rangeLabel } from '../lib/locker-history';
import type { LockerAlert, LockerCommand } from '../types/locker.types';
import { LockerActionsTab } from './LockerActionsTab';

interface LockerDetailSheetProps {
  lockerId: string;
  onClose: () => void;
  /** Called after a status change, an edit or a delete, so the page behind can reload. */
  onChanged: () => void;
}

const DASH = '\u2014';
const TAB_TRIGGER_CLASS = 'flex-none px-3';

// The tabs of the detail. The selected one lives in this sheet, not in the URL, because the
// station sheet that can open this one on top of itself already uses the URL for its own tab.
const LOCKER_TABS = ['overview', 'bookings', 'hardware', 'actions'] as const;
type LockerTab = (typeof LOCKER_TABS)[number];

function CommandList({ commands }: { commands: LockerCommand[] }) {
  if (commands.length === 0) {
    return <p className="text-sm text-muted-foreground">No commands have been sent to this locker yet.</p>;
  }
  return (
    <ul className="divide-y divide-border">
      {commands.map((command) => (
        <li key={command.id} className="space-y-1 py-2.5 first:pt-0 last:pb-0">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium">{humanise(command.command_type)}</span>
            <ToneTag tone={commandStatusTone(command.status)}>{humanise(command.status)}</ToneTag>
          </div>
          <p className="text-xs text-muted-foreground">
            {formatDate(command.created_at)} {'\u00b7'} {capitalise(command.initiated_by)}
          </p>
          {command.failure_reason ? <p className="text-xs" style={{ color: TONE_TEXT.danger }}>{command.failure_reason}</p> : null}
        </li>
      ))}
    </ul>
  );
}

function AlertList({ alerts }: { alerts: LockerAlert[] }) {
  if (alerts.length === 0) {
    return <p className="text-sm text-muted-foreground">No hardware alerts for this locker.</p>;
  }
  return (
    <ul className="divide-y divide-border">
      {alerts.map((alert) => (
        <li key={alert.id} className="space-y-1 py-2.5 first:pt-0 last:pb-0">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium">{alert.title}</span>
            <div className="flex shrink-0 items-center gap-1.5">
              <ToneTag tone={alertSeverityTone(alert.severity)}>{capitalise(alert.severity)}</ToneTag>
              <ToneTag tone={alertStatusTone(alert.status)}>{humanise(alert.status)}</ToneTag>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{alert.description}</p>
          <p className="text-xs text-muted-foreground">{formatDate(alert.created_at)}</p>
        </li>
      ))}
    </ul>
  );
}

function BookingHistory({ history }: { history: ReturnType<typeof useLockerBookings> }) {
  const { bookings, total, page, pages, loading, error, setPage, reload } = history;

  if (error) {
    return (
      <div className="space-y-3">
        <ErrorBanner message={error} />
        <Button type="button" variant="outline" size="sm" onClick={reload}>
          Try again
        </Button>
      </div>
    );
  }
  if (loading && bookings.length === 0) {
    return (
      <div className="space-y-2" aria-busy="true">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }
  if (total === 0) {
    return <EmptyState title="No bookings yet" description="Bookings made on this locker will be listed here." />;
  }

  return (
    <div className="space-y-3" aria-busy={loading}>
      <div className={loading ? 'opacity-60' : undefined}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Booking</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Starts</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bookings.map((booking) => (
              <TableRow key={booking.id}>
                <TableCell>
                  <EntityLink href={bookingDetailHref(booking.id)} ariaLabel={`Open booking ${booking.invoice_number}`}>
                    {booking.invoice_number}
                  </EntityLink>
                </TableCell>
                <TableCell>{booking.user_name || DASH}</TableCell>
                <TableCell>
                  <StatusBadge status={BOOKING_STATUS_VISUAL[booking.status] ?? 'inactive'} label={capitalise(booking.status)} />
                </TableCell>
                <TableCell className="whitespace-nowrap">{formatDate(booking.scheduled_start)}</TableCell>
                <TableCell className="text-right">{formatRupees(booking.final_amount_paise)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{rangeLabel(page, LOCKER_BOOKINGS_PAGE_SIZE, total)}</span>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" disabled={page === 0 || loading} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <Button type="button" variant="outline" size="sm" disabled={page >= pages - 1 || loading} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}

// The locker detail: a wide slide-over with the locker at a glance on the left and tabs on the right.
// The tab bar stays in place; only the content under it scrolls.
export function LockerDetailSheet({ lockerId, onClose, onChanged }: LockerDetailSheetProps) {
  const {
    detail,
    loading,
    error,
    refresh,
    statusLoading,
    statusError,
    changeStatus,
    editLoading,
    editError,
    editDetails,
    deleteLoading,
    deleteError,
    removeLocker,
  } = useLockerDetail(lockerId);
  const [tab, setTab] = useState<LockerTab>('overview');
  const canChangeLocker = useCan('lockers.change');
  const history = useLockerBookings(lockerId, tab === 'bookings');

  const locker = detail?.locker ?? null;
  const booking = detail?.activeBooking ?? null;
  const commands = detail?.recentCommands ?? [];
  const alerts = detail?.recentAlerts ?? [];
  const openAlerts = openAlertCount(alerts);
  const lastCommand = commands[0] ?? null;
  const note = locker ? lockerAvailabilityNote(locker.status, booking !== null) : null;

  // The hook does not reload after a status change, so the sheet does it here.
  async function handleChangeStatus(status: string): Promise<boolean> {
    const changed = await changeStatus(status);
    if (changed) {
      refresh();
      onChanged();
    }
    return changed;
  }

  // The hook reloads the sheet itself after an edit.
  async function handleEdit(patch: LockerPatch): Promise<boolean> {
    const saved = await editDetails(patch);
    if (saved) onChanged();
    return saved;
  }

  async function handleDelete(): Promise<boolean> {
    const deleted = await removeLocker();
    if (deleted) {
      onChanged();
      onClose();
    }
    return deleted;
  }

  return (
    <SlideOver
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="wide"
      bare
      leading={locker ? <IconTile icon={Lock} tone={lockerStatusTone(locker.status)} size={44} /> : undefined}
      title={locker ? `Locker ${locker.locker_number}` : 'Locker'}
      subtitle={locker ? `${locker.station_name} \u00b7 ${locker.station_city}` : undefined}
      headerExtra={
        locker ? (
          <div className="flex flex-wrap items-center gap-2">
            <ToneTag tone={lockerStatusTone(locker.status)}>{capitalise(locker.status)}</ToneTag>
            <ToneTag tone={doorTone(locker.door_status)}>Door: {doorLabel(locker.door_status)}</ToneTag>
            <Button type="button" variant="outline" size="sm" className="ml-auto" onClick={() => refresh()} disabled={loading} aria-label="Refresh locker details">
              <RefreshCw aria-hidden="true" className={loading ? 'animate-spin' : undefined} />
              Refresh
            </Button>
          </div>
        ) : undefined
      }
    >
      {!locker ? (
        <div className="space-y-4 p-5" aria-busy={loading}>
          {error ? (
            <ErrorBanner message={error} />
          ) : (
            <>
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-48 w-full" />
              <Skeleton className="h-32 w-full" />
            </>
          )}
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
          <aside className="space-y-4 border-b border-border bg-muted/30 p-5 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
            {error ? <ErrorBanner message={error} /> : null}

            <SectionCard title={booking ? 'Current booking' : 'Right now'}>
              {booking ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="size-10">
                      <AvatarFallback>{customerInitials(booking.user_name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <EntityLink href={userDetailHref(booking.user_id)} ariaLabel={`Open customer ${booking.user_name || 'without a name'}`}>
                        {booking.user_name || 'Unnamed customer'}
                      </EntityLink>
                      <p className="text-xs text-muted-foreground">{booking.user_phone || DASH}</p>
                    </div>
                  </div>
                  <StackedDetails
                    items={[
                      { label: 'Status', value: humanise(booking.status) },
                      { label: 'Time left', value: <CountdownPill scheduledStart={booking.scheduled_start} scheduledEnd={booking.scheduled_end} /> },
                      {
                        label: 'Booking',
                        value: (
                          <EntityLink href={bookingDetailHref(booking.id)} ariaLabel={`Open booking ${formatShortId(booking.id)}`}>
                            {formatShortId(booking.id)}
                          </EntityLink>
                        ),
                      },
                      { label: 'Amount', value: formatRupees(booking.final_amount_paise) },
                    ]}
                  />
                </div>
              ) : note ? (
                <p className="text-sm" style={{ color: TONE_TEXT[note.tone] }}>{note.text}</p>
              ) : null}
            </SectionCard>

            <SectionCard title="Hardware">
              <StackedDetails
                items={[
                  { label: 'Hardware unit ID', value: locker.esp32_unit_id || DASH },
                  { label: 'Door', value: doorLabel(locker.door_status) },
                  { label: 'Last ping', value: locker.last_ping_at ? formatDate(locker.last_ping_at) : DASH },
                ]}
              />
            </SectionCard>
          </aside>

          <div className="flex min-h-0 flex-col lg:overflow-hidden">
            <Tabs value={tab} onValueChange={(value) => setTab(readChoice(value, LOCKER_TABS, 'overview'))} className="flex min-h-0 flex-1 flex-col gap-0">
              <div className="sticky top-0 z-10 bg-popover px-5 pt-5 lg:static">
                <TabsList variant="line" className="w-full justify-start border-b border-border">
                  <TabsTrigger value="overview" className={TAB_TRIGGER_CLASS}>
                    Overview
                  </TabsTrigger>
                  <TabsTrigger value="bookings" className={TAB_TRIGGER_CLASS}>
                    Bookings
                  </TabsTrigger>
                  <TabsTrigger value="hardware" className={TAB_TRIGGER_CLASS}>
                    Hardware{openAlerts > 0 ? ` (${openAlerts} open)` : ''}
                  </TabsTrigger>
                  <TabsTrigger value="actions" className={TAB_TRIGGER_CLASS}>
                    Actions
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="px-5 pb-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                <TabsContent value="overview" className="space-y-4 pt-4">
                  <SectionCard title="Locker details">
                    <StackedDetails
                      items={[
                        {
                          label: 'Station',
                          value: (
                            <EntityLink href={stationDetailHref(locker.station_id)} ariaLabel={`Open station ${locker.station_name}`}>
                              {locker.station_name}
                            </EntityLink>
                          ),
                        },
                        { label: 'Size', value: sizeLabel(locker.size) },
                        { label: 'Dimensions', value: dimensionsLabel(locker.width_cm, locker.height_cm, locker.depth_cm) },
                        { label: 'Position', value: positionLabel(locker.row_position, locker.column_position) },
                      ]}
                    />
                  </SectionCard>
                  <SectionCard title="Health">
                    <StackedDetails
                      items={[
                        { label: 'Open alerts', value: String(openAlerts) },
                        { label: 'Last command', value: lastCommand ? `${humanise(lastCommand.command_type)} \u00b7 ${humanise(lastCommand.status)}` : DASH },
                        { label: 'Last command at', value: lastCommand ? formatDate(lastCommand.created_at) : DASH },
                      ]}
                    />
                  </SectionCard>
                </TabsContent>

                <TabsContent value="bookings" className="pt-4">
                  <SectionCard title="Booking history">
                    <BookingHistory history={history} />
                  </SectionCard>
                </TabsContent>

                <TabsContent value="hardware" className="space-y-4 pt-4">
                  <SectionCard title="Recent commands">
                    <CommandList commands={commands} />
                  </SectionCard>
                  <SectionCard title={openAlerts > 0 ? `Recent alerts (${openAlerts} open)` : 'Recent alerts'}>
                    <AlertList alerts={alerts} />
                  </SectionCard>
                </TabsContent>

                <TabsContent value="actions" className="pt-4">
                  {canChangeLocker ? (
                    <LockerActionsTab
                      locker={locker}
                      hasCurrentBooking={booking !== null}
                      statusLoading={statusLoading}
                      statusError={statusError}
                      onChangeStatus={handleChangeStatus}
                      editLoading={editLoading}
                      editError={editError}
                      onEdit={handleEdit}
                      deleteLoading={deleteLoading}
                      deleteError={deleteError}
                      onDelete={handleDelete}
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground">Your role can view this locker but not change it.</p>
                  )}
                </TabsContent>
              </div>
            </Tabs>
          </div>
        </div>
      )}
    </SlideOver>
  );
}
