'use client';

import { RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import SlideOver from '@/components/overlay/SlideOver';
import ToneTag from '@/components/shared/ToneTag';
import { TONE_SOFT_BG, TONE_TEXT } from '@/components/shared/tone';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDateOnly, formatTimeOnly } from '@/utils/formatters';
import { useAdminActions } from '../hooks/useAdminActions';
import { adminActionVerdicts, isLocked } from '../lib/admin-people';
import { lastSignInLabel } from '../lib/admin-sign-in';
import { assignableRoles, type Verdict } from '../lib/ceiling';
import { adminStatus, initialsOf } from '../lib/role-detail';
import { isFullAccess, type CataloguedResource, type RolePermissions } from '../lib/role-editor';
import type { AdminUser, Role } from '../types/role.types';
import { roleTone } from './admin-columns';
import { RoleAccessList } from './RoleAccessList';
import { useCan } from '@/lib/use-can';

const CARD_CLASS = 'rounded-2xl border border-border bg-card p-4 shadow-xs';
const TAB_TRIGGER_CLASS = 'flex-none px-3';

type ConfirmKind = 'suspend' | 'reactivate' | 'reset-mfa';

interface ConfirmText {
  title: string;
  body: (name: string) => string;
  button: string;
  busy: string;
  success: (name: string) => string;
  destructive: boolean;
}

const CONFIRM_TEXT: Record<ConfirmKind, ConfirmText> = {
  suspend: {
    title: 'Suspend this admin?',
    body: (name) => `${name} is signed out right away and cannot sign in until you reactivate them.`,
    button: 'Suspend admin',
    busy: 'Suspending…',
    success: (name) => `${name} was suspended.`,
    destructive: true,
  },
  reactivate: {
    title: 'Reactivate this admin?',
    body: (name) => `${name} will be able to sign in again.`,
    button: 'Reactivate admin',
    busy: 'Reactivating…',
    success: (name) => `${name} was reactivated.`,
    destructive: false,
  },
  'reset-mfa': {
    title: 'Reset the authenticator?',
    body: (name) => `${name} is signed out and must set up a new authenticator app the next time they sign in.`,
    button: 'Reset authenticator',
    busy: 'Resetting…',
    success: (name) => `${name}'s authenticator was reset.`,
    destructive: true,
  },
};

function byName(a: Role, b: Role): number {
  return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
}

interface ActionRowProps {
  title: string;
  description: string;
  verdict: Verdict;
  buttonLabel: string;
  destructive?: boolean;
  busy: boolean;
  onPress: () => void;
}

// One action with its explanation. When the action is not allowed, the reason replaces the explanation.
function ActionRow({ title, description, verdict, buttonLabel, destructive = false, busy, onPress }: ActionRowProps) {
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

interface AdminDetailPanelProps {
  person: AdminUser;
  roles: readonly Role[];
  catalogue: CataloguedResource[];
  actor: RolePermissions;
  /** The signed-in admin's own id, so nobody can act on their own account. */
  actorId: string;
  /** Reloads the roles and admins. */
  onChanged: () => Promise<void> | void;
  /** Runs after an action worked, with the sentence to show on the page. */
  onDone: (message: string) => void;
  onClose: () => void;
}

export function AdminDetailPanel({ person, roles, catalogue, actor, actorId, onChanged, onDone, onClose }: AdminDetailPanelProps) {
  const actions = useAdminActions(onChanged);
  const [now] = useState(() => new Date());
  // The role the person has picked in the list. Until they pick, it is the admin's current role.
  const [picked, setPicked] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmKind | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  // Holding the right to change roles and admins comes first. The ceiling rule (no acting on someone above you) is checked after.
  const mayChange = useCan('roles.change');
  const blocked = { allowed: false, reason: 'Your role can view admins but not change them.' } as const;
  const verdicts = mayChange
    ? adminActionVerdicts(actor, actorId, person, roles)
    : { changeRole: blocked, suspend: blocked, reactivate: blocked, resetMfa: blocked };
  const manage = verdicts.changeRole;
  const assignable = useMemo(() => assignableRoles(actor, roles).sort(byName), [actor, roles]);
  const currentRole = roles.find((role) => role.id === person.role_id);
  const selectedRoleId = picked ?? person.role_id;
  const selectedRole = roles.find((role) => role.id === selectedRoleId);
  const shownRole = selectedRole ?? currentRole;
  const roleChanged = selectedRoleId !== person.role_id;
  const status = adminStatus(person.status);
  const locked = isLocked(person, now);
  const text = confirm === null ? null : CONFIRM_TEXT[confirm];

  async function handleChangeRole() {
    if (!manage.allowed || !roleChanged || selectedRole === undefined) return;
    const ok = await actions.changeRole(person.id, selectedRoleId);
    if (ok) onDone(`${person.name} now has the ${selectedRole.name} role.`);
  }

  async function handleConfirm() {
    if (confirm === null) return;
    const verdict = confirm === 'suspend' ? verdicts.suspend : confirm === 'reactivate' ? verdicts.reactivate : verdicts.resetMfa;
    if (!verdict.allowed) return;
    const run = { suspend: actions.suspend, reactivate: actions.reactivate, 'reset-mfa': actions.resetMfa }[confirm];
    const ok = await run(person.id);
    if (ok) {
      setConfirm(null);
      onDone(CONFIRM_TEXT[confirm].success(person.name));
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

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await onChanged();
      setUpdatedAt(new Date());
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <>
      <SlideOver
        open
        onOpenChange={(open) => {
          if (!open && !actions.busy) onClose();
        }}
        title={person.name}
        subtitle={person.email}
        leading={
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-sm font-semibold text-foreground">
            {initialsOf(person.name)}
          </span>
        }
        headerExtra={
          <div className="flex flex-wrap items-center gap-2">
            <ToneTag tone={roleTone(currentRole)}>{person.role_name}</ToneTag>
            <ToneTag tone={status.tone}>{status.label}</ToneTag>
            {locked ? <ToneTag tone="danger">Locked</ToneTag> : null}
            {person.mfa_enabled ? null : <ToneTag tone="warning">No authenticator</ToneTag>}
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
            {manage.allowed ? null : (
              <div className={CARD_CLASS}>
                <h3 className="text-xs font-medium text-muted-foreground">Read-only</h3>
                <p className="mt-2 text-sm text-foreground">{manage.reason}</p>
              </div>
            )}

            <div className={CARD_CLASS}>
              <h3 className="text-xs font-medium text-muted-foreground">Sign-in</h3>
              <dl className="mt-3 space-y-2.5 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted-foreground">Last sign-in</dt>
                  <dd className="text-right text-foreground">
                    {lastSignInLabel(person.last_login_at, now)}
                    {person.last_login_at !== null ? (
                      <span className="block text-xs text-muted-foreground">
                        {formatDateOnly(person.last_login_at)}, {formatTimeOnly(person.last_login_at)}
                      </span>
                    ) : null}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Failed sign-ins</dt>
                  <dd className="tabular-nums text-foreground">{person.failed_login_count}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Account lock</dt>
                  <dd className="text-right text-foreground">
                    {locked && person.locked_until !== null ? `Until ${formatTimeOnly(person.locked_until)}` : 'Not locked'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Authenticator</dt>
                  <dd className="text-foreground">{person.mfa_enabled ? 'On' : 'Not set up'}</dd>
                </div>
              </dl>
            </div>
          </aside>

          <div className="p-5 lg:min-h-0 lg:overflow-y-auto">
            <Tabs defaultValue="access">
              <div className="mb-4 flex items-center justify-between gap-3">
                <TabsList variant="line">
                  <TabsTrigger value="access" className={TAB_TRIGGER_CLASS}>
                    Access
                  </TabsTrigger>
                  <TabsTrigger value="security" className={TAB_TRIGGER_CLASS}>
                    Security
                  </TabsTrigger>
                </TabsList>
                <div className="flex items-center gap-2">
                  {updatedAt ? <span className="text-xs text-muted-foreground">Updated {formatTimeOnly(updatedAt.toISOString())}</span> : null}
                  <Button type="button" variant="ghost" size="sm" onClick={() => void handleRefresh()} disabled={refreshing || actions.busy}>
                    <RefreshCw aria-hidden="true" className={refreshing ? 'size-4 animate-spin' : 'size-4'} />
                    Refresh
                  </Button>
                </div>
              </div>

              <TabsContent value="access">
                {manage.allowed ? (
                  <div className={`${CARD_CLASS} mb-4 space-y-3`}>
                    <div className="space-y-1.5">
                      <Label htmlFor="admin-role">Role</Label>
                      <Select
                        value={selectedRoleId}
                        onValueChange={(value) => {
                          actions.clearError();
                          setPicked(value);
                        }}
                        disabled={actions.busy}
                      >
                        <SelectTrigger id="admin-role" className="w-full">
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
                    </div>
                    {selectedRole !== undefined && isFullAccess(selectedRole.permissions) ? (
                      <div className="rounded-xl px-4 py-3 text-xs" style={{ background: TONE_SOFT_BG.warning, color: TONE_TEXT.warning }}>
                        Full access gives this person every permission, including areas added later.
                      </div>
                    ) : null}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-muted-foreground">
                        {roleChanged && selectedRole !== undefined
                          ? `Changing from ${person.role_name} to ${selectedRole.name}. The new access applies from their next action.`
                          : 'Pick a different role to change it.'}
                      </p>
                      <Button type="button" onClick={() => void handleChangeRole()} disabled={!roleChanged || actions.busy}>
                        {actions.busy ? 'Saving…' : 'Change role'}
                      </Button>
                    </div>
                  </div>
                ) : null}

                <h3 className="mb-3 text-xs font-medium text-muted-foreground">
                  {shownRole !== undefined ? `What ${shownRole.name} allows` : 'What this role allows'}
                </h3>
                {shownRole === undefined ? (
                  <p className="text-sm text-muted-foreground">This admin&apos;s role could not be found.</p>
                ) : catalogue.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Loading access…</p>
                ) : (
                  <RoleAccessList permissions={shownRole.permissions} catalogue={catalogue} />
                )}
              </TabsContent>

              <TabsContent value="security">
                <div className="space-y-3">
                  {person.status === 'suspended' ? (
                    <ActionRow
                      title="Reactivate account"
                      description="Lets this admin sign in again."
                      verdict={verdicts.reactivate}
                      buttonLabel="Reactivate"
                      busy={actions.busy}
                      onPress={() => openConfirm('reactivate')}
                    />
                  ) : (
                    <ActionRow
                      title="Suspend account"
                      description="Signs them out right away. They cannot sign in until you reactivate them."
                      verdict={verdicts.suspend}
                      buttonLabel="Suspend"
                      destructive
                      busy={actions.busy}
                      onPress={() => openConfirm('suspend')}
                    />
                  )}
                  <ActionRow
                    title="Reset authenticator"
                    description="Removes their current authenticator. They set up a new one the next time they sign in."
                    verdict={verdicts.resetMfa}
                    buttonLabel="Reset authenticator"
                    destructive
                    busy={actions.busy}
                    onPress={() => openConfirm('reset-mfa')}
                  />
                </div>
              </TabsContent>
            </Tabs>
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
            <DialogDescription>{text?.body(person.name) ?? ''}</DialogDescription>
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
