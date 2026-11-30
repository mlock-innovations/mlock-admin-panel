import type { AppSettings } from '../types/app-content.types';

export type SettingKey = keyof AppSettings;
export type SettingKind = 'phone' | 'email' | 'url';

export interface SettingField {
  readonly key: SettingKey;
  readonly label: string;
  readonly kind: SettingKind;
  readonly placeholder: string;
  readonly hint?: string;
}

export interface SettingsGroup {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly keys: readonly SettingKey[];
}

export type SettingsErrors = Partial<Record<SettingKey, string>>;

export const SETTING_FIELDS: readonly SettingField[] = [
  { key: 'support_phone', label: 'Support phone', kind: 'phone', placeholder: 'e.g. +919876543210', hint: 'Used by the "Call us" row.' },
  { key: 'support_email', label: 'Support email', kind: 'email', placeholder: 'e.g. support@example.com', hint: 'Used by the "Email support" row.' },
  { key: 'whatsapp_number', label: 'WhatsApp number', kind: 'phone', placeholder: 'e.g. +919876543210', hint: 'With country code. Used by "Chat on WhatsApp". Empty hides that row.' },
  { key: 'instagram_url', label: 'Instagram link', kind: 'url', placeholder: 'e.g. https://www.instagram.com/…' },
  { key: 'youtube_url', label: 'YouTube link', kind: 'url', placeholder: 'e.g. https://www.youtube.com/…' },
  { key: 'linkedin_url', label: 'LinkedIn link', kind: 'url', placeholder: 'e.g. https://www.linkedin.com/…' },
  { key: 'website_url', label: 'Website link', kind: 'url', placeholder: 'e.g. https://mlock.in', hint: 'Empty hides it.' },
  { key: 'terms_url', label: 'Terms of service', kind: 'url', placeholder: 'e.g. https://mlock.in/terms', hint: 'Opened from the login screen and the Profile page.' },
  { key: 'privacy_url', label: 'Privacy policy', kind: 'url', placeholder: 'e.g. https://mlock.in/policy', hint: 'Opened from the login screen and the Profile page.' },
  { key: 'wallet_terms_url', label: 'Wallet terms', kind: 'url', placeholder: 'e.g. https://mlock.in/wallet-terms', hint: 'Opened from the Profile page.' },
];

export const CONTACT_GROUPS: readonly SettingsGroup[] = [
  {
    id: 'reach',
    title: 'Phone and email',
    description: 'Shown on the Profile page of the mobile app. Leave a field empty to hide it there.',
    keys: ['support_phone', 'support_email', 'whatsapp_number'],
  },
  {
    id: 'social',
    title: 'Social links',
    description: 'Each link is a row on the Profile page. Empty ones are hidden.',
    keys: ['instagram_url', 'youtube_url', 'linkedin_url'],
  },
  {
    id: 'website',
    title: 'Website',
    description: 'Shown on the Profile page.',
    keys: ['website_url'],
  },
];

export const LEGAL_GROUPS: readonly SettingsGroup[] = [
  {
    id: 'legal',
    title: 'Legal pages',
    description: 'Opened from the login screen and the Profile page. If a field is empty, the app uses its built-in link, so these pages are never hidden.',
    keys: ['terms_url', 'privacy_url', 'wallet_terms_url'],
  },
];

export function fieldFor(key: SettingKey): SettingField {
  const field = SETTING_FIELDS.find((f) => f.key === key);
  if (!field) throw new Error('Unknown setting: ' + key);
  return field;
}

/** An empty value is always fine (it hides the row). Returns the problem in plain words, or '' when the value is ok. */
export function checkSetting(kind: SettingKind, value: string): string {
  if (value === '') return '';
  if (kind === 'phone' && !/^\+?[0-9]{7,15}$/.test(value)) return 'Digits only, with an optional leading +';
  if (kind === 'email' && !/^\S+@\S+\.\S+$/.test(value)) return 'Not a valid email';
  if (kind === 'url' && !/^https:\/\/\S+$/.test(value)) return 'Must start with https://';
  return '';
}

export function groupKeys(groups: readonly SettingsGroup[]): SettingKey[] {
  return groups.flatMap((g) => [...g.keys]);
}

export function validateSettings(form: AppSettings, keys: readonly SettingKey[]): SettingsErrors {
  const errors: SettingsErrors = {};
  for (const key of keys) {
    const problem = checkSetting(fieldFor(key).kind, form[key].trim());
    if (problem) errors[key] = problem;
  }
  return errors;
}

export function dirtyKeys(form: AppSettings, saved: AppSettings, keys: readonly SettingKey[]): SettingKey[] {
  return keys.filter((key) => form[key].trim() !== saved[key]);
}

export function settingsPayload(form: AppSettings, keys: readonly SettingKey[]): Partial<AppSettings> {
  const payload: Partial<AppSettings> = {};
  for (const key of keys) payload[key] = form[key].trim();
  return payload;
}
