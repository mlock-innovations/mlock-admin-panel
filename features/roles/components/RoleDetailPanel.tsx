'use client';

import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import SlideOver from '@/components/overlay/SlideOver';
import IconTile from '@/components/shared/IconTile';
import { TONE_SOFT_BG, TONE_TEXT } from '@/components/shared/tone';
import ToneTag from '@/components/shared/ToneTag';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDateOnly, formatTimeOnly } from '@/utils/formatters';
import { useRoleActions } from '../hooks/useRoleActions';
import { roleEditability } from '../lib/ceiling';
import { deleteVerdict } from '../lib/role-delete';
import { buildUpdate, draftEdited, draftFromRole, draftProblem, reconcileDraft, type RoleDraft } from '../lib/role-draft';
import { isFullAccess, unknownSettings, unlockedPages, type CataloguedResource, type RolePermissions } from '../lib/role-editor';
import { roleTags } from '../lib/roles-overview';
import type { AdminUser, Role } from '../types/role.types';
import { RoleAccessEditor } from './RoleAccessEditor';
import { RoleAccessList } from './RoleAccessList';
import { RolePeopleList } from './RolePeopleList';
import { roleIcon } from './roles-columns';
import { useCan } from '@/lib/use-can';

interface RoleDetailPanelProps {
  role: Role;
  catalogue: readonly CataloguedResource[];
  admins: readonly AdminUser[];
  /** The signed-in admin's own permissions. Decides whether the role may be edited and which levels may be given. */
  actor: RolePermissions;
  /** The names of all the other roles, to catch a duplicate name before saving. */
  otherNames: readonly string[];
  /** Runs after a successful save, to reload the lists. */
  onChanged: () => Promise<void>;
  /** Runs after a successful save, with the message to show on the page. */
  onSaved: (message: string) => void;
  onClose: () => void;
}

const TAB_TRIGGER_CLASS = 'flex-none px-3';
const CARD_CLASS = 'rounded-2xl border border-border bg-card p-4 shadow-xs';
const TEXTAREA_CLASS =
  'w-full min-w-0 resize-none rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50';

// Everything about one role. Custom roles can be edited here; system roles and roles above your own level are read-only.
export function RoleDetailPanel({ role, catalogue, admins, actor, otherNames, onChanged, onSaved, onClose }: RoleDetailPanelProps) {
  // Holding the right to change roles comes first. The ceiling rule (no editing roles above your own) is checked after.
  const mayChange = useCan('roles.change');
  const verdict = mayChange ? roleEditability(actor, role) : ({ allowed: false, reason: 'Your role can view roles but not change them.' } as const);
  // Until the list of areas has loaded the editor would start from an empty copy and could wipe the role's access, so it stays read-only.
  const canEdit = verdict.allowed && catalogue.length > 0;
  const readOnlyReason = !verdict.allowed ? verdict.reason : catalogue.length === 0 ? 'The list of areas is still loading.' : '';

  const [draft, setDraft] = useState<RoleDraft>(() => draftFromRole(role, catalogue));
  // The role as it was when the draft was last synced. When a fresh copy of the role arrives (after a reload or a save
  // elsewhere), it replaces the draft only if nothing was typed, so unsaved edits are never overwritten silently.
  const [synced, setSynced] = useState(() => ({ role, baseline: draftFromRole(role, catalogue) }));
  if (synced.role !== role) {
    const fresh = draftFromRole(role, catalogue);
    setDraft(reconcileDraft(draft, synced.baseline, fresh));
    setSynced({ role, baseline: fresh });
  }
  const baseline = synced.baseline;
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [confirmReload, setConfirmReload] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const actions = useRoleActions(onChanged);

  const edited = canEdit && draftEdited(draft, baseline);
  const changes = canEdit ? buildUpdate(draft, role, catalogue) : {};
  const nameProblem = canEdit ? draftProblem(draft, otherNames) : null;
  const canSave = canEdit && Object.keys(changes).length > 0 && nameProblem === null && !actions.busy;
  const oldSettings = canEdit ? unknownSettings(role.permissions, catalogue) : [];
  const deletion = deleteVerdict(role, admins.length, verdict);

  const shown = canEdit ? draft.permissions : role.permissions;
  const full = isFullAccess(shown);
  const pages = unlockedPages(shown);
  const { icon, tone } = roleIcon(role);
  const description = role.description?.trim() ?? '';

  function requestClose() {
    if (actions.busy) return;
    if (edited) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  }

  async function handleSave() {
    if (!canSave) return;
    const saved = await actions.save(role.id, changes);
    if (saved) onSaved(`Saved changes to ${draft.name.trim() || role.name}.`);
  }

  // Reloads this role, its people and the page lists.
  async function reload() {
    setRefreshing(true);
    try {
      await onChanged();
      setUpdatedAt(new Date());
    } finally {
      setRefreshing(false);
    }
  }

  // Unsaved edits are only thrown away after the person agrees.
  function handleRefresh() {
    if (edited) {
      setConfirmReload(true);
      return;
    }
    void reload();
  }

  function discardAndReload() {
    setDraft(baseline);
    setConfirmReload(false);
    void reload();
  }

  function closeDeleteDialog() {
    setConfirmDelete(false);
    actions.clearError();
  }

  async function handleDelete() {
    const deleted = await actions.remove(role.id);
    if (deleted) onSaved('Deleted the role ' + role.name + '.');
  }

  return (
    <>
      <SlideOver
        open
        onOpenChange={(open) => {
          if (!open) requestClose();
        }}
        title={role.name}
        subtitle={role.is_system ? 'System role' : 'Custom role'}
        leading={<IconTile icon={icon} tone={tone} size={40} />}
        headerExtra={
          <div className="flex flex-wrap items-center gap-2">
            {roleTags(role).map((tag) => (
              <ToneTag key={tag.label} tone={tag.tone}>
                {tag.label}
              </ToneTag>
            ))}
          </div>
        }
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
                {canEdit ? 'Cancel' : 'Close'}
              </Button>
              {canEdit ? (
                <Button type="button" onClick={() => void handleSave()} disabled={!canSave}>
                  {actions.busy ? 'Saving…' : 'Save changes'}
                </Button>
              ) : null}
            </div>
          </div>
        }
      >
        <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
          <aside className="space-y-4 border-b border-border bg-muted/30 p-5 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
            {canEdit ? (
              <div className={`${CARD_CLASS} space-y-4`}>
                <div className="space-y-1.5">
                  <Label htmlFor="role-name">Name</Label>
                  <Input
                    id="role-name"
                    value={draft.name}
                    onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
                    disabled={actions.busy}
                    aria-invalid={nameProblem !== null}
                    aria-describedby={nameProblem !== null ? 'role-name-problem' : undefined}
                  />
                  {nameProblem !== null ? (
                    <p id="role-name-problem" role="alert" className="text-xs text-destructive">
                      {nameProblem}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="role-description">Description</Label>
                  <textarea
                    id="role-description"
                    rows={3}
                    value={draft.description}
                    onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
                    disabled={actions.busy}
                    placeholder="What this role is for"
                    className={TEXTAREA_CLASS}
                  />
                </div>
              </div>
            ) : (
              <>
                <div className={CARD_CLASS}>
                  <h3 className="text-xs font-medium text-muted-foreground">About this role</h3>
                  <p className="mt-2 text-sm text-foreground">{description !== '' ? description : 'No description.'}</p>
                </div>
                <div className={CARD_CLASS}>
                  <h3 className="text-xs font-medium text-muted-foreground">Read-only</h3>
                  <p className="mt-2 text-sm text-foreground">{readOnlyReason}</p>
                </div>
              </>
            )}

            <div className={CARD_CLASS}>
              <h3 className="text-xs font-medium text-muted-foreground">Details</h3>
              <dl className="mt-3 space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Admins on this role</dt>
                  <dd className="tabular-nums text-foreground">{admins.length}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted-foreground">Created</dt>
                  <dd className="text-right text-foreground">
                    {formatDateOnly(role.created_at)}
                    <span className="block text-xs text-muted-foreground">{formatTimeOnly(role.created_at)}</span>
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted-foreground">Kind</dt>
                  <dd className="text-right text-foreground">{role.is_system ? 'System, cannot be changed' : 'Custom'}</dd>
                </div>
              </dl>
            </div>

            <div className={CARD_CLASS}>
              <h3 className="text-xs font-medium text-muted-foreground">{canEdit ? 'Pages this role will open' : 'Pages this role opens'}</h3>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {full ? (
                  <ToneTag tone="warning">Every page</ToneTag>
                ) : pages.length === 0 ? (
                  <span className="text-sm text-muted-foreground">None</span>
                ) : (
                  pages.map((page) => (
                    <ToneTag key={page.path} tone="neutral">
                      {page.label}
                    </ToneTag>
                  ))
                )}
              </div>
            </div>

            {role.is_system ? null : (
              <div className={CARD_CLASS}>
                <h3 className="text-xs font-medium text-muted-foreground">Delete role</h3>
                <p className="mt-2 text-sm text-foreground">{deletion.allowed ? 'Deletes this role. This cannot be undone from here.' : deletion.reason}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3 text-destructive hover:text-destructive"
                  disabled={!deletion.allowed || actions.busy}
                  onClick={() => setConfirmDelete(true)}
                >
                  Delete role
                </Button>
              </div>
            )}
          </aside>

          <div className="p-5 lg:min-h-0 lg:overflow-y-auto">
            <Tabs defaultValue="access">
              <div className="mb-4 flex items-center justify-between gap-3">
              <TabsList variant="line">
                <TabsTrigger value="access" className={TAB_TRIGGER_CLASS}>
                  Access
                </TabsTrigger>
                <TabsTrigger value="people" className={TAB_TRIGGER_CLASS}>
                  People ({admins.length})
                </TabsTrigger>
              </TabsList>
              <div className="flex items-center gap-2">
              {updatedAt ? <span className="text-xs text-muted-foreground">Updated {formatTimeOnly(updatedAt.toISOString())}</span> : null}
              <Button type="button" variant="ghost" size="sm" onClick={handleRefresh} disabled={refreshing || actions.busy}>
                <RefreshCw aria-hidden="true" className={refreshing ? 'size-4 animate-spin' : 'size-4'} />
                Refresh
              </Button>
              </div>
              </div>
              <TabsContent value="access">
                {canSave && !edited && oldSettings.length === 0 ? (
                  <div className="mb-4 rounded-xl px-4 py-3 text-xs" style={{ background: TONE_SOFT_BG.warning, color: TONE_TEXT.warning }}>
                    This role is stored with settings the editor tidies up, for example Change without View. Saving applies that.
                  </div>
                ) : null}
                {oldSettings.length > 0 ? (
                  <div className="mb-4 rounded-xl px-4 py-3 text-xs" style={{ background: TONE_SOFT_BG.warning, color: TONE_TEXT.warning }}>
                    This role has old settings the panel no longer uses ({oldSettings.join(', ')}). Saving removes them.
                  </div>
                ) : null}
                {canEdit ? (
                  <RoleAccessEditor
                    permissions={draft.permissions}
                    catalogue={catalogue}
                    actor={actor}
                    disabled={actions.busy}
                    onChange={(next) => setDraft((current) => ({ ...current, permissions: next }))}
                  />
                ) : (
                  <RoleAccessList permissions={role.permissions} catalogue={catalogue} />
                )}
              </TabsContent>
              <TabsContent value="people">
                <RolePeopleList admins={admins} />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </SlideOver>

      <Dialog
        open={confirmDelete}
        onOpenChange={(next) => {
          if (!next && !actions.busy) closeDeleteDialog();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this role?</DialogTitle>
            <DialogDescription>{role.name} will be deleted. This cannot be undone from this page.</DialogDescription>
          </DialogHeader>
          {actions.error ? (
            <p role="alert" className="text-sm text-destructive">
              {actions.error}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeDeleteDialog} disabled={actions.busy}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={() => void handleDelete()} disabled={actions.busy}>
              {actions.busy ? 'Deleting…' : 'Delete role'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmReload} onOpenChange={setConfirmReload}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reload this role?</DialogTitle>
            <DialogDescription>You have unsaved changes to {role.name}. Reloading replaces them with what is saved.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmReload(false)}>
              Keep editing
            </Button>
            <Button type="button" variant="destructive" onClick={discardAndReload}>
              Discard and reload
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Discard your changes?</DialogTitle>
            <DialogDescription>You have unsaved changes to {role.name}. They will be lost.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmDiscard(false)}>
              Keep editing
            </Button>
            <Button type="button" variant="destructive" onClick={onClose}>
              Discard changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
