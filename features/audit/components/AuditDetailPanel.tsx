'use client';

import { ArrowRight, ChevronLeft, ChevronRight, ScrollText } from 'lucide-react';
import SlideOver from '@/components/overlay/SlideOver';
import CopyableValue from '@/components/shared/CopyableValue';
import EntityLink from '@/components/shared/EntityLink';
import IconTile from '@/components/shared/IconTile';
import SectionCard from '@/components/shared/SectionCard';
import StackedDetails from '@/components/shared/StackedDetails';
import ToneTag from '@/components/shared/ToneTag';
import { TONE_COLOR, TONE_SOFT_BG, TONE_TEXT } from '@/components/shared/tone';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { describeBrowser } from '@/features/account/lib/account-logic';
import { formatDate, formatRelativeTime, formatShortId } from '@/utils/formatters';
import { useRelatedAudit } from '../hooks/useRelatedAudit';
import { buildDetailRows } from '../lib/audit-detail';
import { actionLabel, actionTone, buildChanges, describeEntry, entityHref, entityLabel, summarizeEntry, type AuditChange } from '../lib/audit-display';
import type { AuditEntry } from '../types/audit.types';

const NONE = '\u2014';

interface AuditDetailPanelProps {
  entry: AuditEntry;
  /** The entry just above in the list (more recent), or null at the top or when this entry is not in the list. */
  newer: AuditEntry | null;
  /** The entry just below in the list (older), or null at the bottom or when this entry is not in the list. */
  older: AuditEntry | null;
  /** For example "Entry 3 of 222", or null when this entry is not in the list. */
  position: string | null;
  onNavigate: (entry: AuditEntry) => void;
  onClose: () => void;
}

function ChangeRow({ change }: { change: AuditChange }) {
  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <p className="text-xs text-muted-foreground">{change.label}</p>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
        {change.kind === 'added' ? <span className="font-medium break-words text-foreground">{change.after}</span> : null}
        {change.kind !== 'added' ? (
          <span className="rounded px-1.5 py-0.5 break-words line-through" style={{ background: TONE_SOFT_BG.danger, color: TONE_TEXT.danger }}>
            {change.before}
          </span>
        ) : null}
        {change.kind === 'changed' ? (
          <>
            <ArrowRight aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="rounded px-1.5 py-0.5 font-medium break-words" style={{ background: TONE_SOFT_BG.success, color: TONE_TEXT.success }}>
              {change.after}
            </span>
          </>
        ) : null}
      </div>
    </li>
  );
}

interface RelatedListProps {
  items: AuditEntry[];
  loading: boolean;
  error: string;
  empty: string;
  meta: (item: AuditEntry) => string;
  onOpen: (entry: AuditEntry) => void;
}

function RelatedList({ items, loading, error, empty, meta, onOpen }: RelatedListProps) {
  if (loading) {
    return (
      <div className="space-y-2">
        {[0, 1, 2].map((row) => (
          <Skeleton key={row} className="h-10 w-full" />
        ))}
      </div>
    );
  }
  if (error) return <p className="text-sm text-muted-foreground">Could not load these. {error}</p>;
  if (items.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const summary = summarizeEntry(item);
        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onOpen(item)}
              className="flex w-full items-start gap-3 rounded-md p-2 text-left transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: TONE_COLOR[actionTone(item.action)] }} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-foreground">{actionLabel(item.action)}</span>
                <span className="block text-xs text-muted-foreground">{meta(item)}</span>
                {summary !== '' ? (
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground" title={summary}>
                    {summary}
                  </span>
                ) : null}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

// The two history lists. Mounted with key={entry.id}, so each entry loads its own.
function AuditRelated({ entry, onOpen }: { entry: AuditEntry; onOpen: (entry: AuditEntry) => void }) {
  const { sameRecord, sameAdmin, loading, error } = useRelatedAudit(entry);
  const adminName = entry.admin_name ?? formatShortId(entry.admin_id);

  return (
    <>
      {entry.entity_id ? (
        <SectionCard title="History of this record">
          <RelatedList
            items={sameRecord}
            loading={loading}
            error={error}
            empty="No other actions were recorded for this record."
            meta={(item) => (item.admin_name ?? formatShortId(item.admin_id)) + ', ' + formatRelativeTime(item.created_at)}
            onOpen={onOpen}
          />
        </SectionCard>
      ) : null}
      <SectionCard title={'More from ' + adminName}>
        <RelatedList
          items={sameAdmin}
          loading={loading}
          error={error}
          empty="No other recent actions by this admin."
          meta={(item) => (item.entity_type ? entityLabel(item.entity_type) : 'Record') + ', ' + formatRelativeTime(item.created_at)}
          onOpen={onOpen}
        />
      </SectionCard>
    </>
  );
}

// One audit entry in a wide panel. Left: who, when and which record. Right: what happened, exactly what changed,
// the history around it, and the raw data under Technical details.
export function AuditDetailPanel({ entry, newer, older, position, onNavigate, onClose }: AuditDetailPanelProps) {
  const changes = buildChanges(entry.before_data, entry.after_data);
  const href = entityHref(entry.entity_type, entry.entity_id);
  const changesTitle = entry.before_data && entry.after_data ? 'What changed' : 'Details recorded';
  const who = entry.admin_name ?? formatShortId(entry.admin_id);

  return (
    <SlideOver
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="wide"
      bare
      leading={<IconTile icon={ScrollText} tone={actionTone(entry.action)} size={44} />}
      title={actionLabel(entry.action)}
      subtitle={describeEntry(entry)}
      headerExtra={
        <div className="flex flex-wrap items-center gap-2">
          {entry.entity_type ? <ToneTag tone="neutral">{entityLabel(entry.entity_type)}</ToneTag> : null}
          <span className="text-xs text-muted-foreground">{formatDate(entry.created_at)}</span>
        </div>
      }
      footer={
        <>
          {position ? <span className="mr-auto self-center text-xs tabular-nums text-muted-foreground">{position}</span> : null}
          <Button
            type="button"
            variant="outline"
            disabled={newer === null}
            onClick={() => {
              if (newer) onNavigate(newer);
            }}
          >
            <ChevronLeft aria-hidden="true" />
            Newer
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={older === null}
            onClick={() => {
              if (older) onNavigate(older);
            }}
          >
            Older
            <ChevronRight aria-hidden="true" />
          </Button>
        </>
      }
    >
      <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
        <aside className="space-y-4 border-b border-border bg-muted/30 p-5 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
          <section aria-label="Entry summary" className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
            <div className="bg-muted/50 px-4 py-4">
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs font-medium text-muted-foreground">Done by</div>
                <ToneTag tone={actionTone(entry.action)}>{actionLabel(entry.action)}</ToneTag>
              </div>
              <div className="mt-2 text-xl font-semibold break-words text-foreground">{who}</div>
              <div className="mt-1 text-xs text-muted-foreground">{formatRelativeTime(entry.created_at)}</div>
            </div>
            <div className="p-4">
              <StackedDetails
                items={[
                  { label: 'When', value: formatDate(entry.created_at) },
                  { label: 'From', value: entry.ip_address ?? NONE },
                  { label: 'Browser', value: describeBrowser(entry.user_agent ?? null) },
                ]}
              />
            </div>
          </section>

          {entry.entity_type || entry.entity_id ? (
            <SectionCard
              title="Record"
              action={
                href ? (
                  <EntityLink href={href} ariaLabel="Open the record this action was done to">
                    Open record
                  </EntityLink>
                ) : undefined
              }
            >
              <StackedDetails
                items={[
                  { label: 'Type', value: entry.entity_type ? entityLabel(entry.entity_type) : NONE },
                  { label: 'ID', value: entry.entity_id ? <CopyableValue value={entry.entity_id} label="record ID" /> : NONE },
                ]}
              />
            </SectionCard>
          ) : null}
        </aside>

        <div className="space-y-4 p-5 lg:min-h-0 lg:overflow-y-auto">
          <SectionCard title="What happened">
            <p className="text-sm leading-relaxed text-foreground">{describeEntry(entry)}</p>
          </SectionCard>

          <SectionCard title={changesTitle} action={changes.length > 0 ? <span className="text-xs text-muted-foreground">{changes.length === 1 ? '1 field' : changes.length + ' fields'}</span> : undefined}>
            {changes.length > 0 ? (
              <ul className="divide-y divide-border">
                {changes.map((change) => (
                  <ChangeRow key={change.field} change={change} />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No details were recorded for this action.</p>
            )}
          </SectionCard>

          <AuditRelated key={entry.id} entry={entry} onOpen={onNavigate} />

          <details className="rounded-2xl border border-border bg-card p-4 shadow-xs">
            <summary className="cursor-pointer text-sm font-semibold text-foreground">Technical details</summary>
            <div className="mt-3 space-y-4">
              <StackedDetails items={buildDetailRows(entry).map(([label, value]) => ({ label, value }))} />
              {entry.before_data ? (
                <div>
                  <p className="mb-1 text-xs text-muted-foreground">Before (raw)</p>
                  <pre className="overflow-auto rounded-md bg-muted p-3 text-xs break-all whitespace-pre-wrap text-foreground">{JSON.stringify(entry.before_data, null, 2)}</pre>
                </div>
              ) : null}
              {entry.after_data ? (
                <div>
                  <p className="mb-1 text-xs text-muted-foreground">After (raw)</p>
                  <pre className="overflow-auto rounded-md bg-muted p-3 text-xs break-all whitespace-pre-wrap text-foreground">{JSON.stringify(entry.after_data, null, 2)}</pre>
                </div>
              ) : null}
            </div>
          </details>
        </div>
      </div>
    </SlideOver>
  );
}
