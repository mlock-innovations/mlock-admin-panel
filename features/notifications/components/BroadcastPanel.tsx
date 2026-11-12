'use client';

import type { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import SlideOver from '@/components/overlay/SlideOver';
import FilterChips, { type ChipOption } from '@/components/shared/FilterChips';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/shared/Field';
import { cn } from '@/lib/utils';
import { useBroadcast, type UseBroadcast } from '../hooks/useBroadcast';
import {
  BROADCAST_BODY_MAX,
  BROADCAST_USERS_MAX,
  EMPTY_BROADCAST_FORM,
  audienceDescription,
  audienceLabel,
  reachLabel,
  type BroadcastAudience,
  type BroadcastChannel,
  type BroadcastPrefill,
} from '../lib/broadcast-form';
import { describeBroadcastResult, type ResultTone } from '../lib/broadcast-result';
import PeoplePicker from './PeoplePicker';
import StationPicker from './StationPicker';
import { TemplatePreview } from './TemplatePreview';

const FORM_ID = 'broadcast-form';

const CHANNEL_OPTIONS: ChipOption<BroadcastChannel>[] = [
  { value: 'push', label: 'Push' },
  { value: 'email', label: 'Email' },
];

const AUDIENCES: BroadcastAudience[] = ['all', 'active_bookings', 'specific', 'station_bookings'];

const TEXTAREA_CLASS =
  'min-h-32 w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30';

const RESULT_TONE_CLASS: Record<ResultTone, string> = {
  success: 'border-[var(--c-success-border)] bg-[var(--c-success-bg)] text-[var(--c-success)]',
  warning: 'border-[var(--c-warning-border)] bg-[var(--c-warning-bg)] text-[var(--c-warning)]',
  danger: 'border-destructive/30 bg-destructive/10 text-destructive',
  neutral: 'border-border bg-muted text-foreground',
};

function EditStep({ flow }: { flow: UseBroadcast }) {
  const { values, errors } = flow.state;

  return (
    <form
      id={FORM_ID}
      onSubmit={(event) => {
        event.preventDefault();
        flow.review();
      }}
      className="space-y-5"
      noValidate
    >
      <div className="space-y-1.5">
        <p className="text-xs text-muted-foreground">Channel</p>
        <FilterChips
          ariaLabel="Channel"
          options={CHANNEL_OPTIONS}
          value={values.channel}
          onChange={(channel) => flow.edit({ channel })}
        />
      </div>

      <div className="space-y-1.5">
        <p className="text-xs text-muted-foreground">Who should receive it</p>
        <div role="radiogroup" aria-label="Audience" className="grid gap-2">
          {AUDIENCES.map((audience) => {
            const selected = values.audience === audience;
            return (
              <button
                key={audience}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => flow.edit({ audience })}
                className={cn(
                  'rounded-lg border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  selected ? 'border-ring bg-muted' : 'border-border hover:bg-muted/60',
                )}
              >
                <span className="block text-sm font-medium text-foreground">{audienceLabel(audience)}</span>
                <span className="block text-xs text-muted-foreground">{audienceDescription(audience)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {values.audience === 'specific' ? (
        <div className="space-y-1.5">
          <PeoplePicker
            selected={values.users}
            onChange={(users) => flow.edit({ users })}
            max={BROADCAST_USERS_MAX}
          />
          {errors.users ? <p className="text-xs text-destructive">{errors.users}</p> : null}
        </div>
      ) : null}

      {values.audience === 'station_bookings' ? (
        <div className="space-y-1.5">
          <StationPicker selected={values.station} onChange={(station) => flow.edit({ station })} invalid={errors.station !== undefined} />
          {errors.station ? <p className="text-xs text-destructive">{errors.station}</p> : null}
        </div>
      ) : null}

      <Field id="broadcast-title" label="Title" error={errors.title}>
        <Input
          id="broadcast-title"
          autoComplete="off"
          value={values.title}
          placeholder="e.g. Your locker is about to expire"
          onChange={(event) => flow.edit({ title: event.target.value })}
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? 'broadcast-title-error' : undefined}
        />
      </Field>

      {values.channel === 'email' ? (
        <Field
          id="broadcast-subject"
          label="Email subject (optional)"
          error={errors.subject}
          hint="If left empty, the title is used as the subject."
        >
          <Input
            id="broadcast-subject"
            autoComplete="off"
            value={values.subject}
            placeholder="e.g. Your booking is confirmed"
            onChange={(event) => flow.edit({ subject: event.target.value })}
            aria-invalid={errors.subject ? true : undefined}
            aria-describedby={errors.subject ? 'broadcast-subject-error' : undefined}
          />
        </Field>
      ) : null}

      <Field
        id="broadcast-body"
        label="Message"
        error={errors.body}
        hint={`${values.body.length} / ${BROADCAST_BODY_MAX} characters`}
      >
        <textarea
          id="broadcast-body"
          value={values.body}
          placeholder="Write the message people will receive"
          onChange={(event) => flow.edit({ body: event.target.value })}
          className={TEXTAREA_CLASS}
          aria-invalid={errors.body ? true : undefined}
          aria-describedby={errors.body ? 'broadcast-body-error' : undefined}
        />
      </Field>
    </form>
  );
}

function SummaryRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium text-foreground">{children}</dd>
    </div>
  );
}

function ConfirmStep({ flow }: { flow: UseBroadcast }) {
  const { values, reach, reachStatus, reachError, sendError, acknowledged } = flow.state;
  const isEmail = values.channel === 'email';
  const blocked = reachStatus === 'failed' || (reachStatus === 'ready' && reach === 0);

  let heading = 'Review before sending';
  let reachText: ReactNode = 'Counting who would receive this…';
  if (reachStatus === 'ready' && reach !== null) {
    heading = reach > 0 ? `Send to ${reachLabel(values.channel, reach)}?` : 'Nobody to send to';
    reachText = reachLabel(values.channel, reach);
  } else if (reachStatus === 'failed') {
    reachText = 'Could not be counted';
  }

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-semibold text-foreground">{heading}</h3>
        {blocked ? null : (
          <p className="mt-1 text-sm text-muted-foreground">Check the preview on the right, then confirm.</p>
        )}
      </div>

      <dl className="divide-y divide-border rounded-lg border border-border px-3">
        <SummaryRow label="Channel">{isEmail ? 'Email' : 'Push notification'}</SummaryRow>
        <SummaryRow label="Audience">{audienceLabel(values.audience)}</SummaryRow>
        {values.audience === 'specific' ? (
          <SummaryRow label="People chosen">{values.users.length}</SummaryRow>
        ) : null}
        {values.audience === 'station_bookings' && values.station !== null ? (
          <SummaryRow label="Station">
            {values.station.label}
          </SummaryRow>
        ) : null}
        <SummaryRow label="Will reach">
          {reachStatus === 'loading' ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              {reachText}
            </span>
          ) : (
            reachText
          )}
        </SummaryRow>
      </dl>

      {reachStatus === 'failed' && reachError ? (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {reachError} Go back and review again to retry.
        </p>
      ) : null}

      {reachStatus === 'ready' && reach === 0 ? (
        <p className="rounded-lg border border-border bg-muted px-3 py-2 text-sm text-foreground">
          No one in this audience can receive this right now. Go back and change the audience.
        </p>
      ) : null}

      {values.audience === 'all' && reachStatus === 'ready' && reach !== null && reach > 0 ? (
        <label htmlFor="broadcast-ack" className="flex items-start gap-2 text-sm text-foreground">
          <input
            id="broadcast-ack"
            type="checkbox"
            checked={acknowledged}
            onChange={(event) => flow.acknowledge(event.target.checked)}
            className="mt-0.5 size-4 accent-primary"
          />
          <span>I understand this goes to every user.</span>
        </label>
      ) : null}

      <p className="text-xs text-muted-foreground">
        Messages cannot be recalled once sent.
        {isEmail ? ' Emails are sent while this window waits, so a large send can take a while.' : ''}
      </p>

      {sendError ? (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {sendError}
        </p>
      ) : null}
    </div>
  );
}

function SendingStep({ isEmail }: { isEmail: boolean }) {
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center" role="status" aria-live="polite">
      <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden="true" />
      <p className="text-sm font-medium text-foreground">Sending…</p>
      <p className="max-w-xs text-xs text-muted-foreground">
        Keep this window open until the result appears.
        {isEmail ? ' Large email sends can take a minute or more.' : ''}
      </p>
    </div>
  );
}

function ResultStep({ flow }: { flow: UseBroadcast }) {
  const { result } = flow.state;
  if (result === null) return null;
  const summary = describeBroadcastResult(result);

  return (
    <div className="space-y-4">
      <div className={cn('rounded-lg border px-4 py-3', RESULT_TONE_CLASS[summary.tone])} role="status">
        <p className="text-base font-semibold">{summary.headline}</p>
        <p className="mt-1 text-sm">{summary.detail}</p>
      </div>
      <dl className="grid grid-cols-3 gap-2">
        {summary.stats.map((stat) => (
          <div key={stat.label} className="rounded-lg border border-border px-3 py-2">
            <dt className="text-xs text-muted-foreground">{stat.label}</dt>
            <dd className="text-lg font-semibold text-foreground">{stat.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

interface BroadcastPanelProps {
  onClose: () => void;
  initialForm?: Partial<BroadcastPrefill>;
}

export function BroadcastPanel({ onClose, initialForm }: BroadcastPanelProps) {
  const flow = useBroadcast({ ...EMPTY_BROADCAST_FORM, ...initialForm });
  const { state } = flow;
  const sending = state.step === 'sending';

  const titles: Record<typeof state.step, string> = {
    edit: 'New broadcast',
    confirm: 'Review and send',
    sending: 'Sending broadcast',
    done: 'Broadcast result',
  };
  const subtitles: Record<typeof state.step, string> = {
    edit: 'Send a push notification or an email to your users.',
    confirm: 'Nothing has been sent yet.',
    sending: 'Please wait.',
    done: 'This is what the server reported.',
  };

  let footer: ReactNode;
  if (state.step === 'edit') {
    footer = (
      <>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" form={FORM_ID}>
          Review
        </Button>
      </>
    );
  } else if (state.step === 'done') {
    footer = (
      <>
        <Button type="button" variant="outline" onClick={() => flow.reset(EMPTY_BROADCAST_FORM)}>
          Send another
        </Button>
        <Button type="button" onClick={onClose}>
          Done
        </Button>
      </>
    );
  } else {
    const ready = state.reachStatus === 'ready' && state.reach !== null && state.reach > 0;
    footer = (
      <>
        <Button type="button" variant="outline" onClick={flow.back} disabled={sending}>
          Back
        </Button>
        <Button type="button" onClick={() => void flow.send()} disabled={!flow.canSend}>
          {sending
            ? 'Sending…'
            : ready && state.reach !== null
              ? `Send to ${reachLabel(state.values.channel, state.reach)}`
              : 'Send'}
        </Button>
      </>
    );
  }

  return (
    <SlideOver
      open
      size="wide"
      bare
      onOpenChange={(next) => {
        if (!next && !sending) onClose();
      }}
      title={titles[state.step]}
      subtitle={subtitles[state.step]}
      footer={footer}
    >
      <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,1fr)_380px] md:grid-rows-[minmax(0,1fr)] md:overflow-hidden">
        <div className="p-5 md:min-h-0 md:overflow-y-auto">
          {state.step === 'edit' ? <EditStep flow={flow} /> : null}
          {state.step === 'confirm' ? <ConfirmStep flow={flow} /> : null}
          {state.step === 'sending' ? <SendingStep isEmail={state.values.channel === 'email'} /> : null}
          {state.step === 'done' ? <ResultStep flow={flow} /> : null}
        </div>

        <aside className="border-t border-border bg-muted/30 p-5 md:min-h-0 md:overflow-y-auto md:border-l md:border-t-0">
          <TemplatePreview values={state.values} />
        </aside>
      </div>
    </SlideOver>
  );
}
