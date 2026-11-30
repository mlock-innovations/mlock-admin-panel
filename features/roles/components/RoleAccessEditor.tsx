'use client';

import { ShieldAlert } from 'lucide-react';
import IconTile from '@/components/shared/IconTile';
import SegmentedControl, { type SegmentOption } from '@/components/shared/SegmentedControl';
import { Switch } from '@/components/ui/switch';
import {
  actorMayGrantExtra,
  availableLevels,
  extrasOf,
  isFullAccess,
  levelOf,
  levelsActorMayGrant,
  setExtra,
  setFullAccess,
  setLevel,
  type AccessLevel,
  type CataloguedResource,
  type RolePermissions,
} from '../lib/role-editor';

interface RoleAccessEditorProps {
  permissions: RolePermissions;
  catalogue: readonly CataloguedResource[];
  /** The signed-in admin's own permissions. Nobody can hand out a level they do not hold themselves. */
  actor: RolePermissions;
  onChange: (next: RolePermissions) => void;
  disabled?: boolean;
}

const LEVEL_LABEL: Record<AccessLevel, string> = { none: 'Not shown', view: 'View only', change: 'View and change' };
const CANNOT_GRANT_HINT = 'You do not have this level yourself, so you cannot give it.';

// The editing version of the Access tab: for each area choose Not shown, View only or View and change.
export function RoleAccessEditor({ permissions, catalogue, actor, onChange, disabled = false }: RoleAccessEditorProps) {
  const full = isFullAccess(permissions);
  const mayGrantFull = isFullAccess(actor);

  return (
    <div className="space-y-4">
      {mayGrantFull || full ? (
        <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
          <IconTile icon={ShieldAlert} tone="warning" size={36} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">Full access</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {full
                ? 'This role can do everything in the panel, including areas added later. Turn this off to choose area by area.'
                : 'Gives this role every permission, including areas added later. Use it only for people you trust completely.'}
            </p>
          </div>
          {mayGrantFull ? (
            <Switch checked={full} onCheckedChange={(on) => onChange(setFullAccess(permissions, on))} disabled={disabled} aria-label="Full access" />
          ) : null}
        </div>
      ) : null}

      {full ? null : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
          {catalogue.map((entry) => {
            const level = levelOf(permissions, entry);
            const mayGrant = levelsActorMayGrant(actor, entry);
            const options: SegmentOption<AccessLevel>[] = availableLevels(entry).map((option) => ({
              value: option,
              label: LEVEL_LABEL[option],
              disabled: !mayGrant.includes(option),
              hint: mayGrant.includes(option) ? undefined : CANNOT_GRANT_HINT,
            }));

            return (
              <li key={entry.resource} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-foreground">{entry.label}</div>
                  {extrasOf(entry).map((extra) => (
                    <label key={extra.action} className="mt-1.5 flex items-center gap-2 text-xs text-muted-foreground">
                      <Switch
                        checked={level !== 'none' && permissions[entry.resource] !== undefined && Array.isArray(permissions[entry.resource]) && (permissions[entry.resource] as string[]).includes(extra.action)}
                        onCheckedChange={(on) => onChange(setExtra(permissions, entry, extra.action, on))}
                        disabled={disabled || level === 'none' || !actorMayGrantExtra(actor, entry, extra.action)}
                        aria-label={`${entry.label}: ${extra.label}`}
                      />
                      {extra.label}
                    </label>
                  ))}
                </div>
                <SegmentedControl
                  ariaLabel={`${entry.label} access`}
                  value={level}
                  options={options}
                  disabled={disabled}
                  onChange={(next) => onChange(setLevel(permissions, entry, next))}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
