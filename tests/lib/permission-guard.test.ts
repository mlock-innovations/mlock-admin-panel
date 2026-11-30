import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Catch-all guard. Every screen that can change data must check a permission, or be listed in ALLOWED below with the
 * reason it is safe. A screen "can change data" when it names a changing API function (one that sends POST, PUT, PATCH
 * or DELETE) or uses a hook that does. A check means the file contains useCan(, canAccess( or permissionsAllow(.
 * The per-button wiring is proved separately in action-wiring.test.ts; this test only stops a new screen being forgotten.
 */

const ROOT = process.cwd();
const FEATURES = join(ROOT, 'features');
const CHECK = /useCan\(|canAccess\(|permissionsAllow\(/;
const CHANGING_CALL = /method:\s*'(POST|PUT|PATCH|DELETE)'/;

const ALLOWED: Record<string, string> = {
  'features/account/components/AccountView.tsx': 'Changing your own password needs no permission: it only affects the signed-in admin.',
  'features/coupons/components/CreateCouponPanel.tsx': 'Opened only from the Create coupon button in CouponsView, which needs coupons.create.',
  'features/payments/components/RefundPaymentDialog.tsx': 'Opened only from RefundPaymentSection, which checks payments:refund.',
  'features/stations/components/AddStationPanel.tsx': 'Opened only from the Add Station button in StationsView, which needs stations.change.',
  'features/stations/components/add/AddStationPhotosStep.tsx': 'A step inside the Add Station panel, which needs stations.change.',
  'features/stations/components/detail/AddLockerForm.tsx': 'Shown only by LockersTab when lockers.change is held.',
  'features/users/components/UserCreditSection.tsx': 'Shown only inside UserDetailSheet and WalletActionsTab, and in both only when wallet.adjust is held.',
  'features/wallet/components/DeductWalletDialog.tsx': 'Opened only from WalletActionsTab, which needs wallet.adjust.',
  'features/wallet/components/WalletDetailSheet.tsx': 'Holds the tabs; the tabs that change data (WalletActionsTab, OutstandingChargesCard) check wallet.adjust themselves.',
  'features/notifications/components/TemplateFormSheet.tsx': 'Opened only by TemplatesPanel, which needs templates.change.',
  'features/roles/components/InviteDetailPanel.tsx': 'Receives canManage (invites:write) from RolesView; Send again and Revoke render only when it is true.',
  'features/roles/components/NewInvitePanel.tsx': 'Opened only from the Invite admin button in RolesView, shown only with invites:write.',
  'features/roles/components/NewRolePanel.tsx': 'Opened only from the New role button in RolesView, shown only with roles:write.',
  'features/app-content/components/AppContentView.tsx': 'Holds the tabs; the tabs that change data (SettingsForm, VersionControlCard, FaqSection) check app-content.change themselves.',
  'features/emergency/components/EmergencyView.tsx': 'The whole Emergency page needs stations:write through PAGE_RULES in lib/page-access.ts.',
  'features/kiosk/components/RegisterKioskDialog.tsx': 'Opened only from the Register screen button in KioskDevicesPanel, shown only with kiosk-devices.manage (hardware:write).',
  'features/kiosk/components/RevokeKioskDialog.tsx': 'Opened only from the Revoke button in KioskDevicesPanel, shown only with kiosk-devices.manage (hardware:write).',
};

interface Source {
  path: string;
  text: string;
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

function loadSources(): Source[] {
  return walk(FEATURES)
    .filter((full) => /\.(ts|tsx)$/.test(full) && !/\.test\./.test(full))
    .map((full) => ({ path: relative(ROOT, full).split(sep).join('/'), text: readFileSync(full, 'utf8') }));
}

// The names of the exported API functions whose body sends a changing request.
function changingFunctions(sources: Source[]): string[] {
  const names: string[] = [];
  for (const source of sources.filter((item) => item.path.includes('/api/'))) {
    for (const chunk of source.text.split('\nexport ').slice(1)) {
      const match = /^(?:async )?function (\w+)/.exec(chunk) ?? /^const (\w+)/.exec(chunk);
      const name = match?.[1];
      if (name !== undefined && CHANGING_CALL.test(chunk)) names.push(name);
    }
  }
  return names;
}

// Every screen (.tsx) that names a changing function, or imports a hook that does, with what it reaches.
function screensThatChangeData(sources: Source[], names: string[]): Map<string, string[]> {
  const others = sources.filter((item) => !item.path.includes('/api/'));
  const direct = new Map<string, string[]>();
  for (const source of others) {
    const used = names.filter((name) => new RegExp(`\\b${name}\\b`).test(source.text));
    if (used.length > 0) direct.set(source.path, used);
  }
  const hooks = [...direct.keys()].filter((path) => path.includes('/hooks/'));
  const screens = new Map<string, string[]>();
  for (const source of others.filter((item) => item.path.endsWith('.tsx'))) {
    const viaHooks = hooks.filter((hook) => {
      const stem = basename(hook).replace(/\.tsx?$/, '');
      return source.text.includes(`/hooks/${stem}'`) || source.text.includes(`/hooks/${stem}"`);
    });
    const reached = [...(direct.get(source.path) ?? []), ...viaHooks.map((hook) => basename(hook))];
    if (reached.length > 0) screens.set(source.path, reached);
  }
  return screens;
}

describe('permission guard for screens that change data', () => {
  const sources = loadSources();
  const names = changingFunctions(sources);
  const screens = screensThatChangeData(sources, names);
  const textOf = new Map(sources.map((source) => [source.path, source.text]));
  const unchecked = [...screens.keys()].filter((path) => !CHECK.test(textOf.get(path) ?? ''));

  it('still finds the changing API functions and the screens that reach them, so the guard cannot go quiet', () => {
    expect(names.length).toBeGreaterThanOrEqual(40);
    expect(screens.size).toBeGreaterThanOrEqual(20);
  });

  it('every such screen checks a permission, or is listed with its reason', () => {
    const missing = unchecked.filter((path) => !(path in ALLOWED));
    expect(
      missing,
      'These screens can change data but check no permission. Add a useCan check (see lib/action-access.ts), or list them in ALLOWED with the reason they are safe.',
    ).toEqual([]);
  });

  it('every listed exception is still needed', () => {
    const stale = Object.keys(ALLOWED).filter((path) => !unchecked.includes(path));
    expect(stale, 'These ALLOWED entries no longer apply (the file now has a check, no longer changes data, or is gone). Remove them.').toEqual([]);
  });

  it('every listed exception explains itself', () => {
    const short = Object.entries(ALLOWED).filter(([, reason]) => reason.trim().length < 20).map(([path]) => path);
    expect(short).toEqual([]);
  });
});
