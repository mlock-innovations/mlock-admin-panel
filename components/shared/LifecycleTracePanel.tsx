// ─── LifecycleTracePanel ──────────────────────────────────────────────────────
// Renders the booking/payment/wallet lifecycle trace as threads.
//
// Each HTTP request or background job (grouped by requestId, carried inside
// details.requestId) is one card with a plain-language title and a status:
// how many steps it logged and whether any of them warned or failed. Work a
// request set off is nested under it as an indented child card. The ONLY link
// used for nesting is the exact one in the data: the commandId. The request
// that persisted a locker command is the parent; later requests/jobs that
// carry the same commandId (the job that published it, the locker's
// acknowledgement) are its children. Anything without such a link (a door
// event, for example) is a top-level card - nothing is guessed from timing.
//
// "No problems" means no warning or error was logged in the recorded steps; it
// does not prove every expected step happened.
//
// Cards with a warning or error start open; the rest start closed so the whole
// booking reads as a short overview. Titles are display-only heuristics built
// from the route and event names; event names, levels, times and messages are
// verbatim, and the raw route and request ID are always shown on the card.
// Times are Asia/Kolkata to the millisecond, with the gap since the previous
// step of the same request. "Copy Log" copies the FULL trace as plain text
// (it ignores filters), in tree order.
//
// Used inside BookingDetailPanel, PaymentDetailSheet, and WalletView.

'use client';

import { useState } from 'react';
import { COLORS } from '@/utils/constants';
import type { LifecycleTraceEntry } from '@/types/common.types';

interface LifecycleTracePanelProps {
  entries: LifecycleTraceEntry[];
  title?: string;
}

type Level = LifecycleTraceEntry['level'];

// info is deliberately blue, not green: INFO means "something was logged",
// it does not mean "this step succeeded".
const LEVEL_COLOR: Record<Level, string> = {
  info: COLORS.accent,
  warn: COLORS.warning,
  error: COLORS.danger,
};

const LEVEL_LABEL: Record<Level, string> = {
  info: 'INFO',
  warn: 'WARN',
  error: 'ERROR',
};

// A step belongs to one section, decided by its event name. request.completed
// (the generic HTTP line) belongs to the whole request, so it only shows
// under All.
type Section = 'booking' | 'payment' | 'locker' | 'notifications' | 'other';

const SECTION_LABEL: Record<Section, string> = {
  booking: 'Booking',
  payment: 'Payment',
  locker: 'Locker & Door',
  notifications: 'Notifications',
  other: 'Request',
};

const TAB_ORDER: Section[] = ['booking', 'payment', 'locker', 'notifications'];

function sectionOf(entry: LifecycleTraceEntry): Section {
  const e = entry.event_type;
  if (e.startsWith('payment.') || e.startsWith('wallet.') || e.startsWith('refund.')) return 'payment';
  if (e.startsWith('locker_control.') || e.startsWith('realtime.')) return 'locker';
  if (e.startsWith('notification.') || e.startsWith('booking_events.')) return 'notifications';
  if (e.startsWith('booking.') || e.startsWith('inventory.')) return 'booking';
  return 'other';
}

const TIME_ZONE = 'Asia/Kolkata';

interface TraceItem {
  entry: LifecycleTraceEntry;
  index: number; // position in the full, unfiltered trace
  deltaMs: number | null; // gap since the previous step (of the same request, once grouped)
}

interface TraceGroup {
  key: string;
  requestId: string | undefined;
  title: string;
  route: string | undefined;
  items: TraceItem[];
  visible: TraceItem[]; // after the Problems-only and section filters
  errors: number;
  warnings: number;
  httpStatus: number | undefined;
  httpDurationMs: number | undefined;
  spanMs: number;
  parent: TraceGroup | undefined;
  children: TraceGroup[];
}

function statusCodeColor(code: number): string {
  if (code >= 200 && code < 300) return COLORS.success;
  if (code >= 300 && code < 400) return COLORS.accent;
  if (code >= 400 && code < 500) return COLORS.warning;
  return COLORS.danger;
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

function formatClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const hms = d.toLocaleTimeString('en-GB', {
    hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: TIME_ZONE,
  });
  return `${hms}.${String(d.getMilliseconds()).padStart(3, '0')}`;
}

function formatDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: TIME_ZONE });
}

function formatDelta(ms: number): string {
  if (ms < 1000) return `+${ms}ms`;
  if (ms < 60_000) return `+${(ms / 1000).toFixed(1)}s`;
  return `+${Math.floor(ms / 60_000)}m ${Math.floor((ms % 60_000) / 1000)}s`;
}

function detailStr(entry: LifecycleTraceEntry, key: string): string | undefined {
  const v = entry.details?.[key];
  return typeof v === 'string' && v.length > 0 ? v : undefined;
}

function detailNum(entry: LifecycleTraceEntry, key: string): number | undefined {
  const v = entry.details?.[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

function requestIdOf(entry: LifecycleTraceEntry): string | undefined {
  return detailStr(entry, 'requestId');
}

function routeOf(items: TraceItem[]): string | undefined {
  for (const { entry } of items) {
    const method = detailStr(entry, 'method');
    const path = detailStr(entry, 'path');
    if (method && path) return `${method} ${path}`;
  }
  return undefined;
}

function groupTitle(requestId: string | undefined, items: TraceItem[], route: string | undefined): string {
  const events = new Set(items.map((it) => it.entry.event_type));
  const hasPrefix = (prefix: string): boolean => items.some((it) => it.entry.event_type.startsWith(prefix));

  // Background work (the retry job, the locker's MQTT messages) has no HTTP
  // route, so name those groups by what they actually did.
  if (!route) {
    if (events.has('locker_control.door_event.applied')) return 'Locker reported a door change';
    if (events.has('locker_control.command.acknowledged')) return 'Locker acknowledged the command';
    const isRetry = events.has('locker_control.command.ack_timeout')
      || events.has('locker_control.command.retry_scheduled')
      || items.some((it) => (detailNum(it.entry, 'attempt') ?? 1) > 1);
    if (isRetry) return 'Retry job re-sent the command to the locker';
    if (events.has('locker_control.command.republished')) return 'Background job sent the command to the locker';
    if (!requestId) return 'Background job / no request attached';
  }

  if (events.has('booking.checkout.completed')) return 'Checkout';

  const path = (route ?? '').toLowerCase();
  if (path.includes('/wallet/topup/webhook')) return 'Wallet top-up webhook (credits the wallet)';
  if (path.includes('/payments/webhook')) return 'Payment webhook';
  if (path.includes('webhook')) return 'Webhook';
  if (path.includes('/wallet/topup/initiate')) return 'Wallet top-up started';
  if (/(unlock|open)/.test(path)) return 'Open Door request';
  if (path.includes('checkout')) return 'Checkout';
  if (route && route.startsWith('POST') && /\/bookings\/?$/.test(path)) return 'Booking created';
  if (hasPrefix('locker_control.') && !route) return 'Locker activity';
  return route ?? 'Request';
}

function buildGroups(entries: LifecycleTraceEntry[], problemsOnly: boolean, section: 'all' | Section): TraceGroup[] {
  const items: TraceItem[] = entries.map((entry, index) => {
    const prev = index > 0 ? entries[index - 1] : undefined;
    let deltaMs: number | null = null;
    if (prev) {
      const diff = new Date(entry.time).getTime() - new Date(prev.time).getTime();
      deltaMs = Number.isNaN(diff) ? null : Math.max(0, diff);
    }
    return { entry, index, deltaMs };
  });

  // Group by request ID across the whole trace, not just neighbours: requests
  // run concurrently, so one request's steps can be interleaved with
  // another's. Groups are ordered by their first step. Steps with no request ID
  // can't be matched to anything, so only adjacent ones are grouped together.
  const raw: { requestId: string | undefined; items: TraceItem[] }[] = [];
  const byRequestId = new Map<string, { requestId: string | undefined; items: TraceItem[] }>();
  for (const item of items) {
    const requestId = requestIdOf(item.entry);
    if (requestId === undefined) {
      const last = raw[raw.length - 1];
      if (last && last.requestId === undefined) last.items.push(item);
      else raw.push({ requestId, items: [item] });
      continue;
    }
    const existing = byRequestId.get(requestId);
    if (existing) {
      existing.items.push(item);
    } else {
      const group = { requestId, items: [item] };
      byRequestId.set(requestId, group);
      raw.push(group);
    }
  }

  const groups: TraceGroup[] = raw.map(({ requestId, items: groupItems }, idx) => {
    // Inside a request, measure the gap from the previous step of the SAME
    // request (the global previous step may belong to a concurrent request).
    // The first step has no gap: a gap measured from another request would
    // read as a delay inside this one. Deltas only measure time within it.
    groupItems.forEach((it, k) => {
      const prevItem = groupItems[k - 1];
      if (k === 0 || !prevItem) {
        it.deltaMs = null;
        return;
      }
      const diff = new Date(it.entry.time).getTime() - new Date(prevItem.entry.time).getTime();
      it.deltaMs = Number.isNaN(diff) ? null : Math.max(0, diff);
    });

    const route = routeOf(groupItems);
    const completed = groupItems.find((it) => it.entry.event_type === 'request.completed');
    const first = groupItems[0];
    const last = groupItems[groupItems.length - 1];
    let spanMs = 0;
    if (first && last) {
      const span = new Date(last.entry.time).getTime() - new Date(first.entry.time).getTime();
      spanMs = Number.isNaN(span) ? 0 : Math.max(0, Math.round(span));
    }

    return {
      key: `${requestId ?? 'none'}-${idx}`,
      requestId,
      title: groupTitle(requestId, groupItems, route),
      route,
      items: groupItems,
      visible: groupItems.filter(
        (it) =>
          (!problemsOnly || it.entry.level !== 'info') &&
          (section === 'all' || sectionOf(it.entry) === section),
      ),
      errors: groupItems.filter((it) => it.entry.level === 'error').length,
      warnings: groupItems.filter((it) => it.entry.level === 'warn').length,
      httpStatus: completed ? detailNum(completed.entry, 'statusCode') : undefined,
      httpDurationMs: completed ? detailNum(completed.entry, 'durationMs') : undefined,
      spanMs,
      parent: undefined,
      children: [],
    };
  });

  // Nest by the exact link in the data: the commandId. The request that
  // persisted a command is the parent; other requests/jobs carrying the same
  // commandId are its children. No timing guesses.
  const persistedBy = new Map<string, TraceGroup>();
  for (const g of groups) {
    for (const it of g.items) {
      if (it.entry.event_type !== 'locker_control.command.persisted') continue;
      const cid = detailStr(it.entry, 'commandId');
      if (cid && !persistedBy.has(cid)) persistedBy.set(cid, g);
    }
  }
  for (const g of groups) {
    if (g.items.some((it) => it.entry.event_type === 'locker_control.command.persisted')) continue;
    for (const it of g.items) {
      const cid = detailStr(it.entry, 'commandId');
      const owner = cid ? persistedBy.get(cid) : undefined;
      if (owner && owner !== g) {
        g.parent = owner;
        owner.children.push(g);
        break;
      }
    }
  }

  return groups;
}

function inTreeOrder(groups: TraceGroup[]): TraceGroup[] {
  const out: TraceGroup[] = [];
  for (const g of groups) {
    if (g.parent) continue;
    out.push(g, ...g.children);
  }
  return out;
}

function commandIdOf(group: TraceGroup): string | undefined {
  for (const it of group.items) {
    const cid = detailStr(it.entry, 'commandId');
    if (cid) return cid;
  }
  return undefined;
}

function problemSummary(g: TraceGroup): { label: string; color: string } {
  const parts: string[] = [];
  if (g.errors > 0) parts.push(`${g.errors} error${g.errors > 1 ? 's' : ''}`);
  if (g.warnings > 0) parts.push(`${g.warnings} warning${g.warnings > 1 ? 's' : ''}`);
  if (parts.length > 0) return { label: parts.join(', '), color: g.errors > 0 ? COLORS.danger : COLORS.warning };

  const childErrors = g.children.reduce((n, c) => n + c.errors, 0);
  const childWarnings = g.children.reduce((n, c) => n + c.warnings, 0);
  if (childErrors > 0) return { label: 'error in a triggered task', color: COLORS.danger };
  if (childWarnings > 0) return { label: 'warning in a triggered task', color: COLORS.warning };
  return { label: 'No problems', color: COLORS.success };
}

function formatEntriesForCopy(entries: LifecycleTraceEntry[]): string {
  const blocks: string[] = [];
  inTreeOrder(buildGroups(entries, false, 'all')).forEach((group) => {
    blocks.push(
      `── ${group.title}${group.route ? ` — ${group.route}` : ''} — request: ${group.requestId ?? '(none)'}`
      + `${group.parent ? ` — triggered by: ${group.parent.title}` : ''} ──`,
    );
    group.items.forEach(({ entry, index, deltaMs }) => {
      const lines: string[] = [];
      const delta = deltaMs === null ? '' : ` (${formatDelta(deltaMs)})`;
      lines.push(`[${index + 1}] ${entry.time}${delta} — ${LEVEL_LABEL[entry.level]} — ${entry.event_type}`);
      if (entry.message) lines.push(`  message: ${entry.message}`);
      if (entry.error_message) lines.push(`  error: ${entry.error_message}`);

      const ids: [string, string | null | undefined][] = [
        ['booking_id', entry.booking_id],
        ['payment_id', entry.payment_id],
        ['refund_id', entry.refund_id],
        ['user_id', entry.user_id],
        ['locker_id', entry.locker_id],
        ['station_id', entry.station_id],
      ];
      lines.push(`  ids: ${ids.map(([k, v]) => `${k}=${v ?? 'null'}`).join(', ')}`);

      if (entry.details && Object.keys(entry.details).length > 0) {
        lines.push(`  details: ${JSON.stringify(entry.details)}`);
      }
      blocks.push(lines.join('\n'));
    });
  });
  return blocks.join('\n\n');
}

interface Chip {
  text: string;
  color: string;
}

function chipsOf(entry: LifecycleTraceEntry): Chip[] {
  const chips: Chip[] = [];
  const statusCode = detailNum(entry, 'statusCode');
  if (statusCode !== undefined) chips.push({ text: `HTTP ${statusCode}`, color: statusCodeColor(statusCode) });
  const commandType = detailStr(entry, 'commandType');
  if (commandType) chips.push({ text: `command: ${commandType}`, color: COLORS.purple });
  const attempt = detailNum(entry, 'attempt');
  const maxAttempts = detailNum(entry, 'maxAttempts');
  if (attempt !== undefined) {
    chips.push({
      text: maxAttempts !== undefined ? `attempt ${attempt}/${maxAttempts}` : `attempt ${attempt}`,
      color: COLORS.warning,
    });
  }
  const doorStatus = detailStr(entry, 'doorStatus');
  if (doorStatus) chips.push({ text: `door: ${doorStatus}`, color: doorStatus === 'closed' ? COLORS.success : COLORS.accent });
  const realtimeType = detailStr(entry, 'realtimeType');
  if (realtimeType) chips.push({ text: `pushed: ${realtimeType}`, color: COLORS.purple });
  const receivers = detailNum(entry, 'receivers');
  if (receivers !== undefined) {
    chips.push({
      text: `${receivers} receiver${receivers === 1 ? '' : 's'}`,
      color: receivers > 0 ? COLORS.textMuted : COLORS.warning,
    });
  }
  const durationMs = detailNum(entry, 'durationMs');
  if (durationMs !== undefined) chips.push({ text: formatDuration(durationMs), color: COLORS.textMuted });
  return chips;
}

interface StepRowProps {
  item: TraceItem;
  isOpen: boolean;
  onToggle: () => void;
  showSectionChip: boolean;
}

function StepRow({ item, isOpen, onToggle, showSectionChip }: StepRowProps) {
  const { entry, deltaMs } = item;
  const chips = chipsOf(entry);
  const entrySection = sectionOf(entry);
  if (showSectionChip && entrySection !== 'other') {
    chips.unshift({ text: SECTION_LABEL[entrySection], color: COLORS.textMuted });
  }
  const hasDetail = Boolean(
    entry.error_message || (entry.details && Object.keys(entry.details).length > 0),
  );
  // Only list IDs that exist: a null ID is usually "not applicable", not "missing".
  const idRows = ([
    ['booking', entry.booking_id],
    ['payment', entry.payment_id],
    ['refund', entry.refund_id],
    ['user', entry.user_id],
    ['locker', entry.locker_id],
    ['station', entry.station_id],
  ] as [string, string | null | undefined][]).filter((row): row is [string, string] => Boolean(row[1]));

  return (
    <div style={{ position: 'relative', paddingLeft: '26px' }}>
      <span style={{
        position: 'absolute', left: '5px', top: '14px',
        width: '10px', height: '10px', borderRadius: '50%',
        background: LEVEL_COLOR[entry.level],
        border: `2px solid ${COLORS.card}`, zIndex: 1,
      }} />

      <div style={{
        border: `1px solid ${entry.level === 'error' ? COLORS.dangerBorder : COLORS.border}`,
        borderRadius: '6px', marginBottom: '8px', overflow: 'hidden', background: COLORS.bg,
      }}>
        <button
          onClick={() => hasDetail && onToggle()}
          style={{
            width: '100%', display: 'flex', alignItems: 'flex-start', gap: '10px',
            padding: '10px 12px', background: 'none', border: 'none',
            cursor: hasDetail ? 'pointer' : 'default', textAlign: 'left',
          }}
        >
          <span style={{
            fontSize: '9px', fontWeight: 700, letterSpacing: '0.04em',
            color: LEVEL_COLOR[entry.level], flexShrink: 0, width: '38px', paddingTop: '3px',
          }}>
            {LEVEL_LABEL[entry.level]}
          </span>

          <span style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '13px', color: COLORS.text, whiteSpace: 'normal', wordBreak: 'break-word' }}>
              {entry.message || entry.event_type}
            </div>
            <div style={{
              fontSize: '10px', color: COLORS.textFaint, marginTop: '2px',
              fontFamily: 'monospace', wordBreak: 'break-all',
            }}>
              {entry.event_type}
            </div>
            {chips.length > 0 && (
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px' }}>
                {chips.map((chip) => (
                  <span key={chip.text} style={{
                    fontSize: '10px', fontWeight: 600, color: chip.color,
                    background: `color-mix(in srgb, ${chip.color} 14%, transparent)`, border: `1px solid ${chip.color}`,
                    borderRadius: '4px', padding: '1px 6px', whiteSpace: 'nowrap',
                  }}>
                    {chip.text}
                  </span>
                ))}
              </div>
            )}
          </span>

          <span style={{ flexShrink: 0, textAlign: 'right' }}>
            <div style={{ fontSize: '11px', color: COLORS.textMuted, fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
              {formatClock(entry.time)}
            </div>
            {deltaMs !== null && (
              <div style={{ fontSize: '10px', color: COLORS.textFaint, fontFamily: 'monospace', marginTop: '2px' }}>
                {formatDelta(deltaMs)}
              </div>
            )}
          </span>

          {hasDetail && (
            <span style={{ fontSize: '10px', color: COLORS.textFaint, flexShrink: 0, paddingTop: '3px' }}>
              {isOpen ? '▲' : '▼'}
            </span>
          )}
        </button>

        {isOpen && hasDetail && (
          <div style={{ padding: '0 12px 12px 12px', borderTop: `1px solid ${COLORS.border}` }}>
            {entry.error_message && (
              <div style={{
                fontSize: '12px', color: COLORS.dangerText, marginTop: '10px',
                background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`,
                borderRadius: '6px', padding: '8px 10px', wordBreak: 'break-word',
              }}>
                {entry.error_message}
              </div>
            )}
            {idRows.length > 0 && (
              <div style={{
                fontSize: '10px', color: COLORS.textFaint, fontFamily: 'monospace',
                marginTop: '10px', wordBreak: 'break-all', lineHeight: 1.6,
              }}>
                {idRows.map(([k, v]) => (
                  <div key={k}>{k}: {v}</div>
                ))}
              </div>
            )}
            {entry.details && Object.keys(entry.details).length > 0 && (
              <details style={{ marginTop: '8px' }}>
                <summary style={{ fontSize: '11px', color: COLORS.textFaint, cursor: 'pointer' }}>
                  Raw details
                </summary>
                <pre style={{
                  fontSize: '11px', color: COLORS.textMuted, marginTop: '8px', background: COLORS.bg,
                  border: `1px solid ${COLORS.border}`, borderRadius: '6px', padding: '10px',
                  overflowX: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                }}>
                  {JSON.stringify(entry.details, null, 2)}
                </pre>
              </details>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

interface ThreadCardProps {
  group: TraceGroup;
  isChild: boolean;
  open: boolean;
  onToggle: () => void;
  expandedSteps: Set<number>;
  onToggleStep: (index: number) => void;
  showSectionChip: boolean;
}

function ThreadCard({ group, isChild, open, onToggle, expandedSteps, onToggleStep, showSectionChip }: ThreadCardProps) {
  const summary = problemSummary(group);
  const first = group.items[0];
  const cid = commandIdOf(group);

  const subtitleParts: string[] = [];
  if (first) {
    subtitleParts.push(isChild ? formatClock(first.entry.time) : `${formatDay(first.entry.time)} ${formatClock(first.entry.time)}`);
  }
  if (group.route) subtitleParts.push(group.route);
  if (group.requestId) subtitleParts.push(`request ${group.requestId}`);
  if (isChild && group.parent) subtitleParts.push(`triggered by "${group.parent.title}"`);
  if (isChild && cid) subtitleParts.push(`command ${cid.slice(0, 8)}`);

  const duration = group.httpDurationMs !== undefined ? group.httpDurationMs : group.spanMs;
  const stepsText = `${group.items.length} step${group.items.length === 1 ? '' : 's'}`;

  return (
    <div style={{
      border: `1px solid ${summary.color === COLORS.danger ? COLORS.dangerBorder : COLORS.border}`,
      borderRadius: '8px', background: COLORS.card, marginBottom: '8px', overflow: 'hidden',
    }}>
      <button
        onClick={onToggle}
        title="No problems = nothing warned or failed in the recorded steps. It does not prove every expected step happened."
        style={{
          width: '100%', display: 'flex', alignItems: 'flex-start', gap: '10px',
          padding: '12px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left',
        }}
      >
        <span style={{
          width: '10px', height: '10px', borderRadius: '50%', background: summary.color,
          flexShrink: 0, marginTop: '4px',
        }} />

        <span style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: '13px', fontWeight: 600, color: COLORS.text, wordBreak: 'break-word' }}>
            {isChild ? '↳ ' : ''}{group.title}
          </div>
          <div style={{
            fontSize: '10px', color: COLORS.textFaint, fontFamily: 'monospace',
            marginTop: '3px', wordBreak: 'break-all', lineHeight: 1.5,
          }}>
            {subtitleParts.join(' · ')}
          </div>
        </span>

        <span style={{ flexShrink: 0, textAlign: 'right' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: summary.color }}>{summary.label}</div>
          <div style={{ fontSize: '10px', color: COLORS.textMuted, marginTop: '3px', whiteSpace: 'nowrap' }}>
            {group.httpStatus !== undefined && (
              <span style={{ color: statusCodeColor(group.httpStatus), fontWeight: 600 }}>
                HTTP {group.httpStatus} ·{' '}
              </span>
            )}
            {formatDuration(duration)} · {stepsText}
          </div>
        </span>

        <span style={{ fontSize: '10px', color: COLORS.textFaint, flexShrink: 0, paddingTop: '3px' }}>
          {open ? '▲' : '▼'}
        </span>
      </button>

      {open && group.visible.length > 0 && (
        <div style={{ padding: '10px 12px 2px 12px', borderTop: `1px solid ${COLORS.border}` }}>
          <div style={{ position: 'relative' }}>
            {group.visible.length > 1 && (
              <div style={{
                position: 'absolute', left: '9px', top: '14px', bottom: '22px',
                width: '2px', background: COLORS.border,
              }} />
            )}
            {group.visible.map((item) => (
              <StepRow
                key={`${item.entry.time}-${item.index}`}
                item={item}
                isOpen={expandedSteps.has(item.index)}
                onToggle={() => onToggleStep(item.index)}
                showSectionChip={showSectionChip}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function LifecycleTracePanel({ entries, title = 'Lifecycle Trace' }: LifecycleTracePanelProps) {
  const [expandedSteps, setExpandedSteps] = useState<Set<number>>(new Set());
  const [threadOverride, setThreadOverride] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);
  const [problemsOnly, setProblemsOnly] = useState(false);
  const [section, setSection] = useState<'all' | Section>('all');

  if (!entries || entries.length === 0) return null;

  function toggleStep(index: number) {
    setExpandedSteps((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index); else next.add(index);
      return next;
    });
  }

  async function handleCopy() {
    const text = formatEntriesForCopy(entries);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable (non-HTTPS/non-localhost context, or permission denied).
      setCopied(false);
    }
  }

  const stats = new Map<Section, { count: number; problems: number }>();
  for (const e of entries) {
    const s = sectionOf(e);
    const cur = stats.get(s) ?? { count: 0, problems: 0 };
    cur.count += 1;
    if (e.level !== 'info') cur.problems += 1;
    stats.set(s, cur);
  }
  const tabs = TAB_ORDER.filter((s) => (stats.get(s)?.count ?? 0) > 0);
  const tabKeys: ('all' | Section)[] = ['all', ...tabs];
  const activeSection: 'all' | Section = section !== 'all' && tabs.includes(section) ? section : 'all';

  const allGroups = buildGroups(entries, problemsOnly, activeSection);
  const totalProblems = entries.filter((e) => e.level !== 'info').length;
  const filterActive = problemsOnly || activeSection !== 'all';

  // A card is shown if it has matching steps, or if one of the cards it
  // triggered does (so a child is never shown without its parent for context).
  const topLevel = allGroups.filter(
    (g) => !g.parent && (g.visible.length > 0 || g.children.some((c) => c.visible.length > 0)),
  );
  const shownGroups = topLevel.flatMap((g) => [g, ...g.children.filter((c) => c.visible.length > 0)]);

  // Cards with a warning or error start open, as does everything while a
  // filter is active; the rest start closed so the booking reads as an overview.
  const isOpen = (g: TraceGroup): boolean => threadOverride[g.key] ?? (filterActive || g.errors > 0 || g.warnings > 0);
  const everyOpen = shownGroups.length > 0 && shownGroups.every((g) => isOpen(g));

  function toggleThread(g: TraceGroup) {
    setThreadOverride((prev) => ({ ...prev, [g.key]: !isOpen(g) }));
  }

  function setAllThreads(open: boolean) {
    const next: Record<string, boolean> = {};
    allGroups.forEach((g) => { next[g.key] = open; });
    setThreadOverride(next);
  }

  const headerButton = (active: boolean, activeColor: string): React.CSSProperties => ({
    fontSize: '11px', color: active ? activeColor : COLORS.textMuted,
    background: 'none', border: `1px solid ${active ? activeColor : COLORS.border}`,
    borderRadius: '5px', padding: '4px 10px', cursor: 'pointer',
  });

  return (
    <div style={{ marginTop: '24px' }}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: '12px', gap: '8px', flexWrap: 'wrap',
      }}>
        <div style={{
          fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase',
          letterSpacing: '0.05em',
        }}>
          {title} ({entries.length} steps{totalProblems > 0 ? `, ${totalProblems} with warnings/errors` : ''})
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button onClick={() => setAllThreads(!everyOpen)} style={headerButton(false, COLORS.accent)}>
            {everyOpen ? 'Collapse all' : 'Expand all'}
          </button>
          <button
            onClick={() => setProblemsOnly((v) => !v)}
            style={headerButton(problemsOnly, COLORS.warning)}
          >
            {problemsOnly ? 'Showing problems only' : 'Problems only'}
          </button>
          <button onClick={handleCopy} style={headerButton(copied, COLORS.success)}>
            {copied ? 'Copied' : 'Copy Log'}
          </button>
        </div>
      </div>

      {tabs.length > 1 && (
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
          {tabKeys.map((key) => {
            const isActive = key === activeSection;
            const count = key === 'all' ? entries.length : stats.get(key)?.count ?? 0;
            const problems = key === 'all' ? totalProblems : stats.get(key)?.problems ?? 0;
            return (
              <button
                key={key}
                onClick={() => setSection(key)}
                style={{
                  fontSize: '11px', cursor: 'pointer', borderRadius: '5px', padding: '4px 10px',
                  color: isActive ? COLORS.text : COLORS.textMuted,
                  background: isActive ? COLORS.cardHover : 'none',
                  border: `1px solid ${isActive ? COLORS.accent : COLORS.border}`,
                  display: 'flex', alignItems: 'center', gap: '6px',
                }}
              >
                {key === 'all' ? 'All' : SECTION_LABEL[key]} ({count})
                {problems > 0 && (
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: COLORS.danger }} />
                )}
              </button>
            );
          })}
        </div>
      )}

      {topLevel.length === 0 && (
        <div style={{ fontSize: '12px', color: COLORS.textMuted, padding: '12px 0' }}>
          {problemsOnly ? 'No warnings or errors in this view.' : 'No steps in this section.'}
        </div>
      )}

      {topLevel.map((g) => (
        <div key={g.key}>
          <ThreadCard
            group={g}
            isChild={false}
            open={isOpen(g)}
            onToggle={() => toggleThread(g)}
            expandedSteps={expandedSteps}
            onToggleStep={toggleStep}
            showSectionChip={activeSection === 'all'}
          />
          {g.children.filter((c) => c.visible.length > 0).map((c) => (
            <div key={c.key} style={{ marginLeft: '18px', paddingLeft: '10px', borderLeft: `2px solid ${COLORS.border}` }}>
              <ThreadCard
                group={c}
                isChild
                open={isOpen(c)}
                onToggle={() => toggleThread(c)}
                expandedSteps={expandedSteps}
                onToggleStep={toggleStep}
                showSectionChip={activeSection === 'all'}
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
