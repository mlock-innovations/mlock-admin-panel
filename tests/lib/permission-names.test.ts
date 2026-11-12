import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BACKEND_PERMISSIONS } from '../helpers/backend-permissions';

/**
 * Every permission name the panel checks must exist in the backend's permission list. A typo (payment:refund instead of
 * payments:refund) would lock admins out for good, or quietly show nothing, and nothing else would notice.
 * The second part keeps the panel's copy of the backend list (tests/helpers/backend-permissions.ts) equal to the real one.
 */

const ROOT = process.cwd();
const read = (relative: string): string => readFileSync(join(ROOT, relative), 'utf8');

interface Pair {
  resource: string;
  action: string;
  where: string;
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

// "resource: 'x', action: 'y'" pairs, as written in the page rules and the action rules.
function pairsFromRules(file: string): Pair[] {
  const pairs: Pair[] = [];
  for (const match of read(file).matchAll(/resource:\s*'(\w+)',\s*action:\s*'(\w+)'/g)) {
    const [, resource, action] = match;
    if (resource !== undefined && action !== undefined) pairs.push({ resource, action, where: file });
  }
  return pairs;
}

// Role template lines: level view means read, level change means write, extras are extra actions.
function pairsFromTemplates(file: string): Pair[] {
  const pairs: Pair[] = [];
  for (const match of read(file).matchAll(/resource:\s*'(\w+)',\s*level:\s*'(view|change)'(?:,\s*extras:\s*\[([^\]]*)\])?/g)) {
    const [, resource, level, extras] = match;
    if (resource === undefined || level === undefined) continue;
    pairs.push({ resource, action: level === 'view' ? 'read' : 'write', where: file });
    for (const extra of (extras ?? '').matchAll(/'(\w+)'/g)) {
      if (extra[1] !== undefined) pairs.push({ resource, action: extra[1], where: file });
    }
  }
  return pairs;
}

// canAccess(permissions, 'resource', 'action') and permissionsAllow(...) written directly in screens.
function pairsFromChecks(): Pair[] {
  const pairs: Pair[] = [];
  const files = ['features', 'app', 'lib', 'components']
    .flatMap((dir) => walk(join(ROOT, dir)))
    .filter((file) => /\.(ts|tsx)$/.test(file) && !/\.test\./.test(file));
  for (const file of files) {
    for (const match of readFileSync(file, 'utf8').matchAll(/(?:canAccess|permissionsAllow)\([^'\n]*'([a-z_]+)',\s*'([a-z_]+)'/g)) {
      const [, resource, action] = match;
      if (resource !== undefined && action !== undefined) pairs.push({ resource, action, where: file.slice(ROOT.length + 1) });
    }
  }
  return pairs;
}

function isKnown(resource: string, action: string): boolean {
  const actions = BACKEND_PERMISSIONS[resource];
  return actions !== undefined && actions.includes(action);
}

describe('permission names used by the panel', () => {
  const pages = pairsFromRules('lib/page-access.ts');
  const actions = pairsFromRules('lib/action-access.ts');
  const templates = pairsFromTemplates('features/roles/lib/role-templates.ts');
  const checks = pairsFromChecks();

  it('still finds the names it is meant to check, so the scan cannot go quiet', () => {
    expect(pages.length).toBeGreaterThanOrEqual(24);
    expect(actions.length).toBeGreaterThanOrEqual(17);
    expect(templates.length).toBeGreaterThanOrEqual(15);
    expect(checks.length).toBeGreaterThanOrEqual(8);
  });

  it('every name exists in the backend permission list', () => {
    const unknown = [...pages, ...actions, ...templates, ...checks]
      .filter((pair) => !isKnown(pair.resource, pair.action))
      .map((pair) => `${pair.resource}:${pair.action} (in ${pair.where})`);
    expect(unknown, 'The panel checks permissions the backend does not have. Fix the typo, or update tests/helpers/backend-permissions.ts if the backend list really changed.').toEqual([]);
  });
});

describe('the panel copy of the backend permission list', () => {
  const realFile = join(ROOT, '..', 'mlock-backend', 'src', 'modules', 'admin', 'permission-catalogue.ts');

  // Reads "{ resource: 'x', label: ..., actions: [VIEW, CHANGE, { action: 'y', ... }] }" lines from the backend file.
  function realCatalogue(): Record<string, string[]> {
    const result: Record<string, string[]> = {};
    for (const line of readFileSync(realFile, 'utf8').split('\n')) {
      const match = /\{\s*resource:\s*'(\w+)'.*?actions:\s*\[(.*)\]\s*\},?\s*$/.exec(line);
      const resource = match?.[1];
      const list = match?.[2];
      if (resource === undefined || list === undefined) continue;
      const actions: string[] = [];
      if (/\bVIEW\b/.test(list)) actions.push('read');
      if (/\bCHANGE\b/.test(list)) actions.push('write');
      for (const extra of list.matchAll(/action:\s*'(\w+)'/g)) {
        if (extra[1] !== undefined) actions.push(extra[1]);
      }
      result[resource] = actions;
    }
    return result;
  }

  it.skipIf(!existsSync(realFile))('matches the real permission-catalogue.ts in mlock-backend', () => {
    const real = realCatalogue();
    expect(Object.keys(real).length).toBeGreaterThanOrEqual(17);
    const sorted = (map: Record<string, readonly string[]>): Record<string, string[]> =>
      Object.fromEntries(Object.entries(map).map(([resource, list]) => [resource, [...list].sort()]));
    expect(sorted(BACKEND_PERMISSIONS), 'tests/helpers/backend-permissions.ts no longer matches the backend list. Update the copy.').toEqual(sorted(real));
  });
});
