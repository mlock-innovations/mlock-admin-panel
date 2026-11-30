'use client';

import { useState } from 'react';
import SlideOver from '@/components/overlay/SlideOver';
import ToneTag from '@/components/shared/ToneTag';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatDateOnly, formatTimeOnly } from '@/utils/formatters';
import { useInviteActions } from '../hooks/useInviteActions';
import type { Verdict } from '../lib/ceiling';
import { inviteStatusLabel } from '../lib/invite-logic';
import { inviteActionVerdicts, inviteExpiryLabel, invitedByLabel } from '../lib/invite-people';
import type { CataloguedResource, RolePermissions } from '../lib/role-editor';
import type { Invite } from '../types/invite.types';
import type { Role } from '../types/role.types';
import { roleTone } from './admin-columns';
import { INVITE_STATUS_TONE } from './invite-columns';
import { RoleAccessList } from './RoleAccessList';

const CARD_CLASS = 'rounded-2xl border border-border bg-card p-4 shadow-xs';

type ConfirmKind = 'resend' | 'revoke';

interface ConfirmText {
  title: string;
  body: (email: string) => string;
  button: string;
  busy: string;
  success: (email: string) => string;
  destructive: boolean;
}

const CONFIRM_TEXT: Record<ConfirmKind, ConfirmText> = {
  resend: {
    title: 'Send this invitation again?',
    body: (email) => `A new link is emailed to ${email}. The old link stops working and its invitation shows as Revoked.`,
    button: 'Send again',
    busy: 'Sending…',
    success: (email) => `A new invitation was sent to ${email}.`,
    destructive: false,
  },
  revoke: {
    title: 'Revoke this invitation?',
    body: (email) => `The link emailed to ${email} stops working. You can invite them again afterwards.`,
    button: 'Revoke invitation',
    busy: 'Revoking…',
    success: (email) => `The invitation to ${email} was revoked.`,
    destructive: true,
  },
};

function stampOf(iso: string): string {
  return `${formatDateOnly(iso)}, ${formatTimeOnly(iso)}`;
}

interface InviteActionRowProps {
  title: string;
  description: string;
  verdict: Verdict;
  buttonLabel: string;
  destructive?: boolean;
  busy: boolean;
  onPress: () => void;
}

// One action with its explanation. When the action is not allowed, the reason replaces the explanation.
function InviteActionRow({ title, description, verdict, buttonLabel, destructive = false, busy, onPress }: InviteActionRowProps) {
  return (
    <div className={`${CARD_CLASS} flex flex-wrap items-center justify-between gap-3`}>
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-medium text-foreground">{title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{verdict.allowed ? description : verdict.reason}</p>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={destructive ? 'text-destructive hover:text-destructive' : undefined}
        disabled={!verdict.allowed || busy}
        onClick={onPress}
      >
        {buttonLabel}
      </Button>
    </div>
  );
}

interface InviteDetailPanelProps {
  invite: Invite;
  roles: readonly Role[];
  catalogue: CataloguedResource[];
  actor: RolePermissions;
  /** Whether the signed-in admin may resend and revoke (invites: write). Without it the panel only shows the invitation. */
  canManage: boolean;
  /** Reloads the invitations. */
  onChanged: () => Promise<void> | void;
  /** Runs after an action worked, with the sentence to show on the page. */
  onDone: (message: string) => void;
  onClose: () => void;
}

export function InviteDetailPanel({ invite, roles, catalogue, actor, canManage, onChanged, onDone, onClose }: InviteDetailPanelProps) {
  const actions = useInviteActions(onChanged);
  const [now] = useState(() => new Date());
  const [confirm, setConfirm] = useState<ConfirmKind | null>(null);

  const verdicts = inviteActionVerdicts(actor, invite, roles);
  const role = roles.find((candidate) => candidate.id === invite.role_id);
  const stillOpen = invite.status === 'pending' || invite.status === 'expired';
  const text = confirm === null ? null : CONFIRM_TEXT[confirm];
  const ending =
    invite.status === 'accepted'
      ? { label: 'Accepted', iso: invite.used_at ?? invite.created_at }
      : invite.status === 'revoked'
        ? { label: 'Revoked', iso: invite.revoked_at ?? invite.created_at }
        : { label: invite.status === 'expired' ? 'Expired' : 'Expires', iso: invite.expires_at };

  async function handleConfirm() {
    if (confirm === null) return;
    const verdict = confirm === 'resend' ? verdicts.resend : verdicts.revoke;
    if (!verdict.allowed) return;
    const ok = confirm === 'resend' ? await actions.resend(invite.id) : await actions.revoke(invite.id);
    if (ok) {
      setConfirm(null);
      onDone(CONFIRM_TEXT[confirm].success(invite.email));
    }
  }

  function openConfirm(kind: ConfirmKind) {
    actions.clearError();
    setConfirm(kind);
  }

  function closeConfirm() {
    actions.clearError();
    setConfirm(null);
  }

  return (
    <>
      <SlideOver
        open
        onOpenChange={(open) => {
          if (!open && !actions.busy) onClose();
        }}
        title={invite.email}
        subtitle={invitedByLabel(invite)}
        leading={
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-sm font-semibold text-foreground">
            {invite.email.charAt(0).toUpperCase()}
          </span>
        }
        headerExtra={
          <div className="flex flex-wrap items-center gap-2">
            <ToneTag tone={roleTone(role)}>{invite.role_name ?? 'Unknown role'}</ToneTag>
            <ToneTag tone={INVITE_STATUS_TONE[invite.status]}>{inviteStatusLabel(invite.status)}</ToneTag>
          </div>
        }
        size="wide"
        bare
        footer={
          <div className="flex w-full items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              {actions.error && confirm === null ? (
                <p role="alert" className="text-sm text-destructive">
                  {actions.error}
                </p>
              ) : null}
            </div>
            <Button type="button" variant="outline" onClick={onClose} disabled={actions.busy}>
              Close
            </Button>
          </div>
        }
      >
        <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
          <aside className="space-y-4 border-b border-border bg-muted/30 p-5 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
            {canManage ? null : (
              <div className={CARD_CLASS}>
                <h3 className="text-xs font-medium text-muted-foreground">Read-only</h3>
                <p className="mt-2 text-sm text-foreground">You can see invitations but not change them.</p>
              </div>
            )}

            <div className={CARD_CLASS}>
              <h3 className="text-xs font-medium text-muted-foreground">Details</h3>
              <dl className="mt-3 space-y-2.5 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted-foreground">Role</dt>
                  <dd className="text-right text-foreground">{invite.role_name ?? 'Unknown role'}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted-foreground">Invited by</dt>
                  <dd className="text-right text-foreground">{invite.invited_by_name ?? 'A former admin'}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted-foreground">Sent</dt>
                  <dd className="text-right text-foreground">{stampOf(invite.created_at)}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted-foreground">{ending.label}</dt>
                  <dd className="text-right text-foreground">
                    {stampOf(ending.iso)}
                    {invite.status === 'pending' ? <span className="block text-xs text-muted-foreground">{inviteExpiryLabel(invite.expires_at, now)}</span> : null}
                  </dd>
                </div>
              </dl>
            </div>
          </aside>

          <div className="p-5 lg:min-h-0 lg:overflow-y-auto">
            {stillOpen && canManage ? (
              <div className="mb-6 space-y-3">
                <InviteActionRow
                  title="Send again"
                  description={
                    invite.status === 'expired'
                      ? 'This invitation has expired. Emails a fresh link that works for 72 hours.'
                      : 'Emails a fresh link and cancels the old one.'
                  }
                  verdict={verdicts.resend}
                  buttonLabel="Send again"
                  busy={actions.busy}
                  onPress={() => openConfirm('resend')}
                />
                <InviteActionRow
                  title="Revoke invitation"
                  description="Cancels the link, so the person can no longer use it."
                  verdict={verdicts.revoke}
                  buttonLabel="Revoke"
                  destructive
                  busy={actions.busy}
                  onPress={() => openConfirm('revoke')}
                />
              </div>
            ) : null}

            {invite.status === 'accepted' ? (
              <div className={`${CARD_CLASS} mb-6`}>
                <h3 className="text-sm font-medium text-foreground">Accepted</h3>
                <p className="mt-1 text-sm text-muted-foreground">This person set up their account and now appears under Admin users.</p>
              </div>
            ) : null}
            {invite.status === 'revoked' ? (
              <div className={`${CARD_CLASS} mb-6`}>
                <h3 className="text-sm font-medium text-foreground">Revoked</h3>
                <p className="mt-1 text-sm text-muted-foreground">This link no longer works. To invite them again, use Invite admin.</p>
              </div>
            ) : null}

            <h3 className="mb-3 text-xs font-medium text-muted-foreground">{role !== undefined ? `What ${role.name} allows` : 'What this role allows'}</h3>
            {role === undefined ? (
              <p className="text-sm text-muted-foreground">This invitation&apos;s role could not be found.</p>
            ) : catalogue.length === 0 ? (
              <p className="text-sm text-muted-foreground">Loading access…</p>
            ) : (
              <RoleAccessList permissions={role.permissions} catalogue={catalogue} />
            )}
          </div>
        </div>
      </SlideOver>

      <Dialog
        open={confirm !== null}
        onOpenChange={(next) => {
          if (!next && !actions.busy) closeConfirm();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{text?.title ?? ''}</DialogTitle>
            <DialogDescription>{text?.body(invite.email) ?? ''}</DialogDescription>
          </DialogHeader>
          {actions.error ? (
            <p role="alert" className="text-sm text-destructive">
              {actions.error}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeConfirm} disabled={actions.busy}>
              Cancel
            </Button>
            <Button type="button" variant={text?.destructive ? 'destructive' : 'default'} onClick={() => void handleConfirm()} disabled={actions.busy}>
              {actions.busy ? (text?.busy ?? 'Working…') : (text?.button ?? 'Confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
