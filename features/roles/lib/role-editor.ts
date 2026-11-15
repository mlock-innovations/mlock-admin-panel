// The rules of the role editor, as plain functions with no React and no network. Every function returns a new
// object and never changes its input. The screens only draw what these functions decide.
//
// The model: for each area of the panel a role has one level - none, view, or view and change - plus optional
// extra switches (like "Send broadcasts"). View is required for everything else, so choosing Change or an extra
// always includes View. The list of areas and actions comes from the backend (GET /admin-panel/roles/catalogue).

import { PAGE_RULES, ruleAllows } from '@/lib/page-access';
import type { PageRule } from '@/lib/page-access';

export type AccessLevel = 'none' | 'view' | 'change';
export type RolePermissions = Record<string, string[] | boolean>;

export interface CataloguedAction {
  action: string;
  label: string;
}

export interface CataloguedResource {
  resource: string;
  label: string;
  actions: readonly CataloguedAction[];
}

const READ = 'read';
const WRITE = 'write';
const MAX_NAME_LENGTH = 100;

function actionNames(entry: CataloguedResource): string[] {
  return entry.actions.map((a) => a.action);
}

/** The actions a role lists for a resource, or nothing when the value is missing or not a list. */
function listFor(permissions: RolePermissions, resource: string): string[] {
  const value = permissions[resource];
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

/** Keeps only the wanted actions, in the order the catalogue lists them. */
function inCatalogueOrder(entry: CataloguedResource, wanted: ReadonlySet<string>): string[] {
  return actionNames(entry).filter((action) => wanted.has(action));
}

function withResource(permissions: RolePermissions, resource: string, actions: string[]): RolePermissions {
  const next: RolePermissions = { ...permissions };
  if (actions.length === 0) delete next[resource];
  else next[resource] = actions;
  return next;
}

function joinList(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

export function extrasOf(entry: CataloguedResource): CataloguedAction[] {
  return entry.actions.filter((a) => a.action !== READ && a.action !== WRITE);
}

export function availableLevels(entry: CataloguedResource): AccessLevel[] {
  const names = actionNames(entry);
  const levels: AccessLevel[] = ['none'];
  if (names.includes(READ)) levels.push('view');
  if (names.includes(READ) && names.includes(WRITE)) levels.push('change');
  return levels;
}

export function levelOf(permissions: RolePermissions, entry: CataloguedResource): AccessLevel {
  const list = listFor(permissions, entry.resource);
  if (actionNames(entry).includes(WRITE) && list.includes(WRITE)) return 'change';
  if (list.includes(READ)) return 'view';
  return 'none';
}

export function setLevel(permissions: RolePermissions, entry: CataloguedResource, level: AccessLevel): RolePermissions {
  if (!availableLevels(entry).includes(level)) return { ...permissions };
  if (level === 'none') return withResource(permissions, entry.resource, []);
  const extraNames = extrasOf(entry).map((a) => a.action);
  const keptExtras = listFor(permissions, entry.resource).filter((action) => extraNames.includes(action));
  const wanted = new Set<string>([READ, ...keptExtras]);
  if (level === 'change') wanted.add(WRITE);
  return withResource(permissions, entry.resource, inCatalogueOrder(entry, wanted));
}

export function hasExtra(permissions: RolePermissions, entry: CataloguedResource, action: string): boolean {
  return extrasOf(entry).some((a) => a.action === action) && listFor(permissions, entry.resource).includes(action);
}

export function setExtra(permissions: RolePermissions, entry: CataloguedResource, action: string, on: boolean): RolePermissions {
  if (!extrasOf(entry).some((a) => a.action === action)) return { ...permissions };
  const wanted = new Set<string>(listFor(permissions, entry.resource));
  if (on) {
    wanted.add(action);
    if (actionNames(entry).includes(READ)) wanted.add(READ);
  } else {
    wanted.delete(action);
  }
  return withResource(permissions, entry.resource, inCatalogueOrder(entry, wanted));
}

export function isFullAccess(permissions: RolePermissions): boolean {
  return permissions['all'] === true;
}

export function setFullAccess(permissions: RolePermissions, on: boolean): RolePermissions {
  if (on) return { all: true };
  const next: RolePermissions = { ...permissions };
  delete next['all'];
  return next;
}

/** The levels the signed-in admin may hand out on a resource: only what they hold themselves (view needs read; change needs read and write). */
export function levelsActorMayGrant(actor: RolePermissions, entry: CataloguedResource): AccessLevel[] {
  const offered = availableLevels(entry);
  if (isFullAccess(actor)) return offered;
  const held = listFor(actor, entry.resource);
  const levels: AccessLevel[] = ['none'];
  if (offered.includes('view') && held.includes(READ)) levels.push('view');
  if (offered.includes('change') && held.includes(READ) && held.includes(WRITE)) levels.push('change');
  return levels;
}

export function actorMayGrantExtra(actor: RolePermissions, entry: CataloguedResource, action: string): boolean {
  if (!extrasOf(entry).some((a) => a.action === action)) return false;
  if (isFullAccess(actor)) return true;
  const held = listFor(actor, entry.resource);
  return held.includes(action) && held.includes(READ);
}

/** What will be saved: only known areas and actions, in catalogue order, with View added wherever anything else is granted. */
export function cleanPermissions(permissions: RolePermissions, catalogue: readonly CataloguedResource[]): RolePermissions {
  if (isFullAccess(permissions)) return { all: true };
  const clean: RolePermissions = {};
  for (const entry of catalogue) {
    const known = new Set(actionNames(entry));
    const wanted = new Set(listFor(permissions, entry.resource).filter((action) => known.has(action)));
    if (wanted.size === 0) continue;
    if (known.has(READ)) wanted.add(READ);
    clean[entry.resource] = inCatalogueOrder(entry, wanted);
  }
  return clean;
}

/** Settings the editor cannot show (so saving would remove them): unknown areas, and unknown actions such as '*'. */
export function unknownSettings(permissions: RolePermissions, catalogue: readonly CataloguedResource[]): string[] {
  const found: string[] = [];
  for (const key of Object.keys(permissions)) {
    if (key === 'all') continue;
    const entry = catalogue.find((r) => r.resource === key);
    if (!entry) {
      found.push(key);
      continue;
    }
    const known = actionNames(entry);
    for (const action of listFor(permissions, key)) {
      if (!known.includes(action)) found.push(`${key}: ${action}`);
    }
  }
  return found;
}

function comparable(permissions: RolePermissions): string {
  if (isFullAccess(permissions)) return 'ALL';
  const rows = Object.keys(permissions)
    .filter((key) => key !== 'all')
    .map((key): [string, string[]] => [key, [...new Set(listFor(permissions, key))].sort()])
    .filter(([, list]) => list.length > 0)
    .sort((a, b) => a[0].localeCompare(b[0]));
  return JSON.stringify(rows);
}

/** True when two roles grant exactly the same things, whatever the order. Used to enable Save only when something changed. */
export function permissionsEqual(a: RolePermissions, b: RolePermissions): boolean {
  return comparable(a) === comparable(b);
}

/** One plain sentence about what a role can do, built from what would actually be saved. */
export function summarize(permissions: RolePermissions, catalogue: readonly CataloguedResource[]): string {
  if (isFullAccess(permissions)) return 'Full access to everything.';
  const clean = cleanPermissions(permissions, catalogue);
  const viewOnly: string[] = [];
  const change: string[] = [];
  const extras: string[] = [];
  for (const entry of catalogue) {
    const level = levelOf(clean, entry);
    if (level === 'none') continue;
    const label = entry.label.toLowerCase();
    if (level === 'change') change.push(label);
    else viewOnly.push(label);
    for (const extra of extrasOf(entry)) {
      if (hasExtra(clean, entry, extra.action)) extras.push(extra.label.toLowerCase());
    }
  }
  if (viewOnly.length === 0 && change.length === 0) return 'No access yet.';
  const parts: string[] = [];
  if (viewOnly.length > 0) parts.push(`view ${joinList(viewOnly)}`);
  if (change.length > 0) parts.push(`change ${joinList(change)}`);
  const sentence = `Can ${parts.join(' and ')}.`;
  return extras.length > 0 ? `${sentence} Also: ${joinList(extras)}.` : sentence;
}

/** The panel pages a role can open, using the same rules the menu and the page gate use. */
export function unlockedPages(permissions: RolePermissions): PageRule[] {
  return PAGE_RULES.filter((rule) => ruleAllows(permissions, rule));
}

/** Null when the name is fine, otherwise the sentence to show. Names are compared ignoring capitals and surrounding spaces. */
export function validateRoleName(name: string, otherNames: readonly string[]): string | null {
  const trimmed = name.trim();
  if (trimmed === '') return 'Give the role a name.';
  if (trimmed.length > MAX_NAME_LENGTH) return `Use ${MAX_NAME_LENGTH} characters or fewer.`;
  const lower = trimmed.toLowerCase();
  if (otherNames.some((other) => other.trim().toLowerCase() === lower)) return `A role named "${trimmed}" already exists.`;
  return null;
}
