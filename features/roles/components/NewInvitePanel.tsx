'use client';

import { Mail } from 'lucide-react';
import { useMemo, useState } from 'react';
import SlideOver from '@/components/overlay/SlideOver';
import IconTile from '@/components/shared/IconTile';
import { TONE_SOFT_BG, TONE_TEXT } from '@/components/shared/tone';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useInviteActions } from '../hooks/useInviteActions';
import { assignableRoles } from '../lib/ceiling';
import { inviteProblem, normalizeEmail } from '../lib/invite-people';
import { isFullAccess, type CataloguedResource, type RolePermissions } from '../lib/role-editor';
import type { Invite } from '../types/invite.types';
import type { AdminUser, Role } from '../types/role.types';
import { RoleAccessList } from './RoleAccessList';

const CARD_CLASS = 'rounded-2xl border border-border bg-card p-4 shadow-xs';

function byName(a: Role, b: Role): number {
  return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
}

interface NewInvitePanelProps {
  roles: readonly Role[];
  catalogue: CataloguedResource[];
  /** The signed-in admin's own permissions. Nobody can invite someone into a role with more access than they hold. */
  actor: RolePermissions;
  /** The invitations already sent, to catch a repeat before sending. */
  invites: readonly Invite[];
  /** The existing admins, to catch an email that already has an account. */
  admins: readonly AdminUser[];
  /** Reloads the invitations after one was sent. */
  onChanged: () => Promise<void> | void;
  /** Runs after the invitation was sent, with the message to show on the page. */
  onSent: (message: string) => void;
  onClose: () => void;
}

// Invites a new admin: type their email, pick a role, send. They get an email with a link that works once.
export function NewInvitePanel({ roles, catalogue, actor, invites, admins, onChanged, onSent, onClose }: NewInvitePanelProps) {
  const actions = useInviteActions(onChanged);
  const [email, setEmail] = useState('');
  const [roleId, setRoleId] = useState('');
  const [touched, setTouched] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const assignable = useMemo(() => assignableRoles(actor, roles).sort(byName), [actor, roles]);
  const selectedRole = roles.find((role) => role.id === roleId);
  // The role is handled on its own (Send stays off until one is chosen), so only email problems are shown under the email.
  const emailProblem = inviteProblem(email, roleId === '' ? 'unchosen' : roleId, invites, admins);
  const showEmailProblem = touched && emailProblem !== null;
  const canSend = emailProblem === null && selectedRole !== undefined && !actions.busy;
  const dirty = email.trim() !== '' || roleId !== '';

  function requestClose() {
    if (actions.busy) return;
    if (dirty) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  }

  async function handleSend() {
    if (!canSend) return;
    const ok = await actions.send(email, roleId);
    if (ok) onSent(`Invitation sent to ${normalizeEmail(email)}.`);
  }

  return (
    <>
      <SlideOver
        open
        onOpenChange={(open) => {
          if (!open) requestClose();
        }}
        title="Invite admin"
        subtitle="They get an email with a link to set up their account"
        leading={<IconTile icon={Mail} tone="neutral" size={40} />}
        size="wide"
        bare
        footer={
          <div className="flex w-full items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              {actions.error ? (
                <p role="alert" className="text-sm text-destructive">
                  {actions.error}
                </p>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" onClick={requestClose} disabled={actions.busy}>
                Cancel
              </Button>
              <Button type="button" onClick={() => void handleSend()} disabled={!canSend}>
                {actions.busy ? 'Sending…' : 'Send invitation'}
              </Button>
            </div>
          </div>
        }
      >
        <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
          <aside className="space-y-4 border-b border-border bg-muted/30 p-5 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
            <div className={`${CARD_CLASS} space-y-4`}>
              <div className="space-y-1.5">
                <Label htmlFor="invite-email">Email address</Label>
                <Input
                  id="invite-email"
                  type="email"
                  autoComplete="off"
                  value={email}
                  onChange={(event) => {
                    actions.clearError();
                    setEmail(event.target.value);
                  }}
                  onBlur={() => setTouched(true)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      void handleSend();
                    }
                  }}
                  disabled={actions.busy}
                  placeholder="name@company.com"
                  aria-invalid={showEmailProblem}
                  aria-describedby={showEmailProblem ? 'invite-email-problem' : undefined}
                />
                {showEmailProblem ? (
                  <p id="invite-email-problem" role="alert" className="text-xs text-destructive">
                    {emailProblem}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="invite-role">Role</Label>
                <Select
                  value={roleId}
                  onValueChange={(value) => {
                    actions.clearError();
                    setRoleId(value);
                  }}
                  disabled={actions.busy || assignable.length === 0}
                >
                  <SelectTrigger id="invite-role" className="w-full">
                    <SelectValue placeholder="Choose a role" />
                  </SelectTrigger>
                  <SelectContent>
                    {assignable.map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {assignable.length === 0 ? (
                  <p className="text-xs text-muted-foreground">There is no role you are allowed to give. Ask an admin with more access.</p>
                ) : null}
              </div>

              {selectedRole !== undefined && isFullAccess(selectedRole.permissions) ? (
                <div className="rounded-xl px-4 py-3 text-xs" style={{ background: TONE_SOFT_BG.warning, color: TONE_TEXT.warning }}>
                  Full access gives this person every permission, including areas added later.
                </div>
              ) : null}
            </div>

            <div className={CARD_CLASS}>
              <h3 className="text-xs font-medium text-muted-foreground">After you send it</h3>
              <p className="mt-2 text-sm text-foreground">
                They open the link in the email, choose a password and set up an authenticator app. The link works once and expires after 72 hours.
              </p>
            </div>
          </aside>

          <div className="p-5 lg:min-h-0 lg:overflow-y-auto">
            <h3 className="mb-3 text-xs font-medium text-muted-foreground">
              {selectedRole !== undefined ? `What ${selectedRole.name} allows` : 'What the role allows'}
            </h3>
            {selectedRole === undefined ? (
              <p className="text-sm text-muted-foreground">Choose a role to see what this person will be able to do.</p>
            ) : catalogue.length === 0 ? (
              <p className="text-sm text-muted-foreground">Loading access…</p>
            ) : (
              <RoleAccessList permissions={selectedRole.permissions} catalogue={catalogue} />
            )}
          </div>
        </div>
      </SlideOver>

      <Dialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Discard this invitation?</DialogTitle>
            <DialogDescription>You have started an invitation that has not been sent. Closing now throws it away.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmDiscard(false)}>
              Keep editing
            </Button>
            <Button type="button" variant="destructive" onClick={onClose}>
              Discard
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
