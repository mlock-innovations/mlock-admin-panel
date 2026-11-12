'use client';

import { Shield } from 'lucide-react';
import { useState } from 'react';
import SlideOver from '@/components/overlay/SlideOver';
import IconTile from '@/components/shared/IconTile';
import { TONE_TEXT } from '@/components/shared/tone';
import ToneTag from '@/components/shared/ToneTag';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { useRoleActions } from '../hooks/useRoleActions';
import { draftEdited, type RoleDraft } from '../lib/role-draft';
import { isFullAccess, summarize, unlockedPages, validateRoleName, type CataloguedResource, type RolePermissions } from '../lib/role-editor';
import { applyTemplate, buildNewRole, newRoleProblem, ROLE_TEMPLATES, suggestName } from '../lib/role-templates';
import { RoleAccessEditor } from './RoleAccessEditor';

const CARD_CLASS = 'rounded-2xl border border-border bg-card p-4 shadow-xs';
const TEXTAREA_CLASS =
  'w-full min-w-0 resize-none rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50';
const BLANK: RoleDraft = { name: '', description: '', permissions: {} };
const BLANK_ID = 'blank';

interface StartOptionProps {
  id: string;
  title: string;
  description: string;
  selected: boolean;
  disabled: boolean;
  onPick: (id: string) => void;
}

function StartOption({ id, title, description, selected, disabled, onPick }: StartOptionProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={() => onPick(id)}
      className={cn(
        'rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
        selected ? 'border-primary bg-accent' : 'border-border hover:bg-accent',
      )}
    >
      <span className="block text-sm font-medium text-foreground">{title}</span>
      <span className="mt-0.5 block text-xs text-muted-foreground">{description}</span>
    </button>
  );
}

interface NewRolePanelProps {
  catalogue: readonly CataloguedResource[];
  /** The signed-in admin's own permissions. Nobody can hand out access they do not hold themselves. */
  actor: RolePermissions;
  /** The names of all existing roles, to catch a duplicate name before creating. */
  otherNames: readonly string[];
  /** Reloads the roles and admins after the role was created. */
  onChanged: () => Promise<void>;
  /** Runs after the role was created, with the message to show on the page. */
  onCreated: (message: string) => void;
  onClose: () => void;
}

// Creates a role: pick a starting point (blank or a template), then name it and adjust its access before creating.
export function NewRolePanel({ catalogue, actor, otherNames, onChanged, onCreated, onClose }: NewRolePanelProps) {
  const actions = useRoleActions(onChanged);
  const [startId, setStartId] = useState(BLANK_ID);
  // The draft as the chosen starting point made it. "Edited" means different from this.
  const [baseline, setBaseline] = useState<RoleDraft>(BLANK);
  const [draft, setDraft] = useState<RoleDraft>(BLANK);
  const [pendingStart, setPendingStart] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const edited = draftEdited(draft, baseline);
  const typedName = draft.name.trim() !== '';
  const nameProblem = typedName ? validateRoleName(draft.name, otherNames) : null;
  const problem = newRoleProblem(draft, otherNames, catalogue);
  const accessHint = typedName && nameProblem === null ? problem : null;
  const canCreate = problem === null && catalogue.length > 0 && !actions.busy;
  const full = isFullAccess(draft.permissions);
  const pages = unlockedPages(draft.permissions);

  function draftFor(id: string): RoleDraft {
    const template = ROLE_TEMPLATES.find((candidate) => candidate.id === id);
    if (template === undefined) return BLANK;
    return {
      name: suggestName(template.name, otherNames),
      description: template.description,
      permissions: applyTemplate(template, catalogue, actor),
    };
  }

  function applyStart(id: string) {
    const next = draftFor(id);
    setStartId(id);
    setBaseline(next);
    setDraft(next);
    setPendingStart(null);
    actions.clearError();
  }

  // Replacing what the person has typed or chosen needs their agreement.
  function startFrom(id: string) {
    if (id === startId) return;
    if (edited) {
      setPendingStart(id);
      return;
    }
    applyStart(id);
  }

  function requestClose() {
    if (actions.busy) return;
    if (edited) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  }

  async function handleCreate() {
    if (!canCreate) return;
    const created = await actions.create(buildNewRole(draft, catalogue));
    if (created) onCreated(`Created the role ${draft.name.trim()}.`);
  }

  return (
    <>
      <SlideOver
        open
        onOpenChange={(open) => {
          if (!open) requestClose();
        }}
        title="New role"
        subtitle="Choose what this role can do"
        leading={<IconTile icon={Shield} tone="neutral" size={40} />}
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
              <Button type="button" onClick={() => void handleCreate()} disabled={!canCreate}>
                {actions.busy ? 'Creating…' : 'Create role'}
              </Button>
            </div>
          </div>
        }
      >
        <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
          <aside className="space-y-4 border-b border-border bg-muted/30 p-5 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
            <div className={CARD_CLASS}>
              <h3 className="text-xs font-medium text-muted-foreground">Start from</h3>
              <div className="mt-3 grid gap-2">
                <StartOption
                  id={BLANK_ID}
                  title="Blank"
                  description="Choose every area yourself."
                  selected={startId === BLANK_ID}
                  disabled={actions.busy}
                  onPick={startFrom}
                />
                {ROLE_TEMPLATES.map((template) => (
                  <StartOption
                    key={template.id}
                    id={template.id}
                    title={template.name}
                    description={template.description}
                    selected={startId === template.id}
                    disabled={actions.busy}
                    onPick={startFrom}
                  />
                ))}
              </div>
            </div>

            <div className={`${CARD_CLASS} space-y-4`}>
              <div className="space-y-1.5">
                <Label htmlFor="new-role-name">Name</Label>
                <Input
                  id="new-role-name"
                  value={draft.name}
                  onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
                  disabled={actions.busy}
                  placeholder="For example, Night shift"
                  aria-invalid={nameProblem !== null}
                  aria-describedby={nameProblem !== null ? 'new-role-name-problem' : undefined}
                />
                {nameProblem !== null ? (
                  <p id="new-role-name-problem" role="alert" className="text-xs text-destructive">
                    {nameProblem}
                  </p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-role-description">Description</Label>
                <textarea
                  id="new-role-description"
                  rows={3}
                  value={draft.description}
                  onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
                  disabled={actions.busy}
                  placeholder="What this role is for"
                  className={TEXTAREA_CLASS}
                />
              </div>
            </div>

            <div className={CARD_CLASS}>
              <h3 className="text-xs font-medium text-muted-foreground">Pages this role will open</h3>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {full ? (
                  <ToneTag tone="warning">Every page</ToneTag>
                ) : pages.length === 0 ? (
                  <span className="text-sm text-muted-foreground">None yet</span>
                ) : (
                  pages.map((page) => (
                    <ToneTag key={page.path} tone="neutral">
                      {page.label}
                    </ToneTag>
                  ))
                )}
              </div>
            </div>
          </aside>

          <div className="p-5 lg:min-h-0 lg:overflow-y-auto">
            <div className="mb-4">
              <h3 className="text-sm font-medium text-foreground">Access</h3>
              <p className="mt-1 text-xs text-muted-foreground">{summarize(draft.permissions, catalogue)}</p>
              {accessHint !== null ? (
                <p className="mt-1 text-xs" style={{ color: TONE_TEXT.warning }}>
                  {accessHint}
                </p>
              ) : null}
            </div>
            <RoleAccessEditor
              permissions={draft.permissions}
              catalogue={catalogue}
              actor={actor}
              disabled={actions.busy}
              onChange={(next) => setDraft((current) => ({ ...current, permissions: next }))}
            />
          </div>
        </div>
      </SlideOver>

      <Dialog
        open={pendingStart !== null}
        onOpenChange={(next) => {
          if (!next) setPendingStart(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Replace what you have entered?</DialogTitle>
            <DialogDescription>Choosing another starting point replaces the name, description and access you have entered.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPendingStart(null)}>
              Keep editing
            </Button>
            <Button type="button" variant="destructive" onClick={() => (pendingStart !== null ? applyStart(pendingStart) : undefined)}>
              Replace
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Discard this new role?</DialogTitle>
            <DialogDescription>You have started a new role. Closing now throws it away.</DialogDescription>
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
