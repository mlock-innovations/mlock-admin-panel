import type { VersionPolicy } from '../types/app-content.types';

const VERSION_PATTERN = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/;
const STORE_PATTERN = /^https:\/\/play\.google\.com\/\S+$/;

/** True when version `a` is newer than `b`. Compares numbers part by part, so 1.10.0 is above 1.9.0. */
export function isAbove(a: string, b: string): boolean {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const x = pa[i] as number;
    const y = pb[i] as number;
    if (x !== y) return x > y;
  }
  return false;
}

export function trimPolicy(form: VersionPolicy): VersionPolicy {
  return { minVersion: form.minVersion.trim(), latestVersion: form.latestVersion.trim(), playStoreUrl: form.playStoreUrl.trim() };
}

export function policyDirty(form: VersionPolicy, saved: VersionPolicy): boolean {
  const t = trimPolicy(form);
  return t.minVersion !== saved.minVersion || t.latestVersion !== saved.latestVersion || t.playStoreUrl !== saved.playStoreUrl;
}

/** Checks a trimmed policy. Returns the problem in plain words, or '' when it is fine to save. */
export function checkVersionPolicy(policy: VersionPolicy): string {
  const { minVersion: min, latestVersion: latest, playStoreUrl: url } = policy;
  if (min && !VERSION_PATTERN.test(min)) return 'Minimum version must look like 1.2.3';
  if (latest && !VERSION_PATTERN.test(latest)) return 'Latest version must look like 1.2.3';
  if (min && !latest) return 'Set the latest released version before setting a minimum version';
  if (min && latest && isAbove(min, latest)) return 'The minimum version cannot be higher than the latest released version';
  if (url && !STORE_PATTERN.test(url)) return 'Play Store link must start with https://play.google.com/';
  return '';
}

/** True when saving would lock more customers out: the minimum is newly set or raised. */
export function blocksMoreUsers(next: VersionPolicy, current: VersionPolicy): boolean {
  return next.minVersion !== '' && (current.minVersion === '' || isAbove(next.minVersion, current.minVersion));
}
