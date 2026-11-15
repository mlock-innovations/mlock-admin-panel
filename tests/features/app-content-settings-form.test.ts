import { describe, expect, it } from 'vitest';
import type { AppSettings } from '@/features/app-content/types/app-content.types';
import {
  CONTACT_GROUPS,
  LEGAL_GROUPS,
  SETTING_FIELDS,
  checkSetting,
  dirtyKeys,
  fieldFor,
  groupKeys,
  settingsPayload,
  validateSettings,
} from '@/features/app-content/lib/settings-form';

// The rules for the contact and legal settings forms.

const saved: AppSettings = {
  support_phone: '+919826080407',
  support_email: 'help@mlock.in',
  whatsapp_number: '+919826080407',
  instagram_url: 'https://www.instagram.com/mlock',
  youtube_url: '',
  linkedin_url: '',
  terms_url: 'https://mlock.in/terms',
  privacy_url: 'https://mlock.in/policy',
  wallet_terms_url: 'https://mlock.in/wallet-terms',
  website_url: 'https://mlock.in',
};

describe('checkSetting', () => {
  it('accepts an empty value for every kind, because an empty field just hides the row', () => {
    expect(checkSetting('phone', '')).toBe('');
    expect(checkSetting('email', '')).toBe('');
    expect(checkSetting('url', '')).toBe('');
  });

  it('accepts a phone number with digits and an optional leading plus', () => {
    expect(checkSetting('phone', '+919826080407')).toBe('');
    expect(checkSetting('phone', '9826080407')).toBe('');
  });

  it('rejects a phone number with letters, spaces or too few digits', () => {
    expect(checkSetting('phone', 'call me')).not.toBe('');
    expect(checkSetting('phone', '+91 98260 80407')).not.toBe('');
    expect(checkSetting('phone', '12345')).not.toBe('');
  });

  it('accepts a normal email and rejects one without a domain', () => {
    expect(checkSetting('email', 'help@mlock.in')).toBe('');
    expect(checkSetting('email', 'help@')).not.toBe('');
    expect(checkSetting('email', 'help mlock.in')).not.toBe('');
  });

  it('only accepts links that start with https://', () => {
    expect(checkSetting('url', 'https://mlock.in')).toBe('');
    expect(checkSetting('url', 'http://mlock.in')).not.toBe('');
    expect(checkSetting('url', 'mlock.in')).not.toBe('');
    expect(checkSetting('url', 'https://')).not.toBe('');
  });
});

describe('validateSettings', () => {
  it('returns no errors for the saved values', () => {
    expect(validateSettings(saved, groupKeys([...CONTACT_GROUPS, ...LEGAL_GROUPS]))).toEqual({});
  });

  it('names exactly the fields that are wrong', () => {
    const form = { ...saved, support_email: 'nope', terms_url: 'http://mlock.in/terms' };
    const errors = validateSettings(form, groupKeys([...CONTACT_GROUPS, ...LEGAL_GROUPS]));
    expect(Object.keys(errors).sort()).toEqual(['support_email', 'terms_url']);
  });

  it('ignores a bad value in a field that is not part of the form being saved', () => {
    const form = { ...saved, terms_url: 'nope' };
    expect(validateSettings(form, groupKeys(CONTACT_GROUPS))).toEqual({});
  });

  it('trims spaces before checking', () => {
    expect(validateSettings({ ...saved, website_url: '  https://mlock.in  ' }, ['website_url'])).toEqual({});
  });
});

describe('dirtyKeys', () => {
  it('is empty when nothing changed, even if the saved values have no spaces and the form has trailing ones', () => {
    expect(dirtyKeys({ ...saved, support_email: 'help@mlock.in  ' }, saved, ['support_email'])).toEqual([]);
  });

  it('lists only the fields that changed', () => {
    const form = { ...saved, youtube_url: 'https://youtube.com/@mlock' };
    expect(dirtyKeys(form, saved, groupKeys(CONTACT_GROUPS))).toEqual(['youtube_url']);
  });
});

describe('settingsPayload', () => {
  it('sends the trimmed value of every field in the form, and nothing else', () => {
    const payload = settingsPayload({ ...saved, website_url: ' https://mlock.in ' }, ['website_url', 'support_email']);
    expect(payload).toEqual({ website_url: 'https://mlock.in', support_email: 'help@mlock.in' });
  });
});

describe('groups', () => {
  it('place every setting in exactly one section, so none is left out of the page', () => {
    const placed = groupKeys([...CONTACT_GROUPS, ...LEGAL_GROUPS]);
    expect([...placed].sort()).toEqual(SETTING_FIELDS.map((f) => f.key).sort());
    expect(new Set(placed).size).toBe(placed.length);
  });

  it('give every section a plain title and a description', () => {
    for (const group of [...CONTACT_GROUPS, ...LEGAL_GROUPS]) {
      expect(group.title).not.toBe(group.title.toUpperCase());
      expect(group.description.length).toBeGreaterThan(10);
    }
  });

  it('describe each field with a kind', () => {
    expect(fieldFor('support_phone').kind).toBe('phone');
    expect(fieldFor('support_email').kind).toBe('email');
    expect(fieldFor('terms_url').kind).toBe('url');
  });
});

describe('placeholders', () => {
  it('always start with "e.g." so an example can never be mistaken for a saved value', () => {
    for (const field of SETTING_FIELDS) expect(field.placeholder.startsWith('e.g. ')).toBe(true);
  });
});
