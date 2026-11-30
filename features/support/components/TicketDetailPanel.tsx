'use client';

import { useState } from 'react';
import { Headphones } from 'lucide-react';
import SlideOver from '@/components/overlay/SlideOver';
import CopyableValue from '@/components/shared/CopyableValue';
import EntityLink from '@/components/shared/EntityLink';
import IconTile from '@/components/shared/IconTile';
import SectionCard from '@/components/shared/SectionCard';
import SegmentedControl, { type SegmentOption } from '@/components/shared/SegmentedControl';
import StackedDetails from '@/components/shared/StackedDetails';
import ToneTag from '@/components/shared/ToneTag';
import { TONE_TEXT } from '@/components/shared/tone';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useCan } from '@/lib/use-can';
import { bookingDetailHref, userDetailHref } from '@/utils/entity-links';
import { formatDate, formatRelativeTime, formatRupees } from '@/utils/formatters';
import { updateTicket } from '../api/support.api';
import { useTicket } from '../hooks/useTicket';
import { isActive, priorityLabel, priorityTone, statusLabel, statusTone } from '../lib/support-display';
import { PRIORITIES, isPriority, type TicketPriority, type TicketRow, type UpdateTicketPayload } from '../types/support.types';

const NONE = '\u2014';
const NOTE_MAX_LENGTH = 2000;

const PRIORITY_OPTIONS: readonly SegmentOption<TicketPriority>[] = PRIORITIES.map((value) => ({ value, label: priorityLabel(value) }));

interface TicketDetailPanelProps {
  ticketId: string;
  /** The row from the list, so the header is filled before the full ticket arrives. */
  row: TicketRow | null;
  /** Called after any change, so the list and the counts refresh. */
  onChanged: () => void;
  onClose: () => void;
}

// One ticket in a wide panel. Left: the customer, the booking and the ticket's own details.
// Right: what the customer wrote, and the actions. The panel stays open after each change.
export function TicketDetailPanel({ ticketId, row, onChanged, onClose }: TicketDetailPanelProps) {
  const { ticket, loading, error, reload, retry } = useTicket(ticketId);
  const canUpdate = useCan('support.update');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [note, setNote] = useState('');

  const status = ticket?.status ?? row?.status ?? 'open';
  const priority = ticket?.priority ?? row?.priority ?? 'medium';
  const created = ticket?.created_at ?? row?.created_at;

  async function run(payload: UpdateTicketPayload): Promise<void> {
    setSaving(true);
    setSaveError('');
    try {
      await updateTicket(ticketId, payload);
      await reload();
      onChanged();
      setNote('');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not update the ticket');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SlideOver
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="wide"
      bare
      leading={<IconTile icon={Headphones} tone={priorityTone(priority)} size={44} />}
      title={ticket?.subject ?? row?.subject ?? 'Support ticket'}
      subtitle={created ? `Opened ${formatRelativeTime(created)}` : ''}
      headerExtra={
        <div className="flex flex-wrap items-center gap-2">
          <ToneTag tone={statusTone(status)}>{statusLabel(status)}</ToneTag>
          <ToneTag tone={priorityTone(priority)}>{priorityLabel(priority)} priority</ToneTag>
        </div>
      }
      footer={
        <Button type="button" variant="outline" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
        <aside className="space-y-4 border-b border-border bg-muted/30 p-5 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
          {ticket ? (
            <>
              <section aria-label="Customer" className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
                <div className="bg-muted/50 px-4 py-4">
                  <div className="text-xs font-medium text-muted-foreground">Customer</div>
                  <div className="mt-2 text-xl font-semibold break-words text-foreground">{ticket.user_name ?? 'Unknown customer'}</div>
                </div>
                <div className="space-y-3 p-4">
                  <StackedDetails items={[{ label: 'Phone', value: ticket.user_phone ? <CopyableValue value={ticket.user_phone} label="phone number" /> : NONE }]} />
                  {ticket.user_id ? (
                    <EntityLink href={userDetailHref(ticket.user_id)} ariaLabel="Open this customer">
                      Open customer
                    </EntityLink>
                  ) : null}
                </div>
              </section>

              {ticket.booking_id ? (
                <SectionCard
                  title="Booking"
                  action={
                    <EntityLink href={bookingDetailHref(ticket.booking_id)} ariaLabel="Open the booking this ticket is about">
                      Open booking
                    </EntityLink>
                  }
                >
                  <StackedDetails
                    items={[
                      { label: 'Invoice', value: ticket.invoice_number ?? NONE },
                      { label: 'Status', value: ticket.booking_status ? <span className="capitalize">{ticket.booking_status.replace(/_/g, ' ')}</span> : NONE },
                      { label: 'Amount', value: ticket.booking_amount_paise === null ? NONE : formatRupees(Number(ticket.booking_amount_paise)) },
                    ]}
                  />
                </SectionCard>
              ) : null}

              <SectionCard title="Ticket">
                <StackedDetails
                  items={[
                    { label: 'Opened', value: formatDate(ticket.created_at) },
                    { label: 'Last update', value: formatRelativeTime(ticket.updated_at) },
                    ...(ticket.resolved_at ? [{ label: 'Resolved', value: formatDate(ticket.resolved_at) }] : []),
                    { label: 'Owner', value: ticket.assigned_to_name ?? 'Nobody yet' },
                    { label: 'ID', value: <CopyableValue value={ticket.id} label="ticket ID" /> },
                  ]}
                />
              </SectionCard>
            </>
          ) : (
            <div className="space-y-3">
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          )}
        </aside>

        <div className="space-y-4 p-5 lg:min-h-0 lg:overflow-y-auto">
          {error ? (
            <SectionCard title="Could not load this ticket">
              <p className="mb-3 text-sm text-muted-foreground">{error}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => void retry()}>
                Try again
              </Button>
            </SectionCard>
          ) : null}

          {loading && !ticket ? (
            <div className="space-y-3">
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : null}

          {ticket ? (
            <>
              <SectionCard title="What the customer wrote">
                <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">{ticket.description}</p>
              </SectionCard>

              {!isActive(ticket.status) && ticket.resolution ? (
                <SectionCard title="Resolution">
                  <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">{ticket.resolution}</p>
                  {ticket.resolved_at ? <p className="mt-2 text-xs text-muted-foreground">Resolved {formatDate(ticket.resolved_at)}</p> : null}
                </SectionCard>
              ) : null}

              {canUpdate ? (
                <SectionCard title="Handle this ticket">
                  <div className="space-y-5">
                    {saveError ? (
                      <p role="alert" className="text-sm" style={{ color: TONE_TEXT.danger }}>
                        {saveError}
                      </p>
                    ) : null}

                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted-foreground">Priority</p>
                      <SegmentedControl
                        ariaLabel="Ticket priority"
                        value={isPriority(priority) ? priority : 'medium'}
                        options={PRIORITY_OPTIONS}
                        onChange={(next) => void run({ priority: next })}
                        disabled={saving}
                      />
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted-foreground">Owner</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm text-foreground">{ticket.assigned_to_name ?? 'Nobody yet'}</span>
                        <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => void run({ assignedTo: 'me' })}>
                          Assign to me
                        </Button>
                        {ticket.assigned_to ? (
                          <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={() => void run({ assignedTo: null })}>
                            Unassign
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    {isActive(ticket.status) ? (
                      <div className="space-y-2">
                        {ticket.status === 'open' ? (
                          <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => void run({ status: 'in_progress' })}>
                            Start working
                          </Button>
                        ) : null}
                        <label htmlFor="ticket-resolution" className="block text-xs font-medium text-muted-foreground">
                          Resolution note
                        </label>
                        <textarea
                          id="ticket-resolution"
                          value={note}
                          onChange={(event) => setNote(event.target.value)}
                          maxLength={NOTE_MAX_LENGTH}
                          rows={4}
                          placeholder="What was done to fix this? The note is saved on the ticket."
                          className="w-full resize-y rounded-md border border-border bg-card p-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <Button type="button" size="sm" disabled={saving || note.trim() === ''} onClick={() => void run({ status: 'resolved', resolution: note.trim() })}>
                            Mark resolved
                          </Button>
                          <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => void run({ status: 'closed' })}>
                            Close without a note
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => void run({ status: 'open' })}>
                          Reopen ticket
                        </Button>
                        {ticket.status === 'resolved' ? (
                          <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={() => void run({ status: 'closed' })}>
                            Close ticket
                          </Button>
                        ) : null}
                      </div>
                    )}
                  </div>
                </SectionCard>
              ) : (
                <p className="text-sm text-muted-foreground">Your role can view this ticket but not change it.</p>
              )}
            </>
          ) : null}
        </div>
      </div>
    </SlideOver>
  );
}
