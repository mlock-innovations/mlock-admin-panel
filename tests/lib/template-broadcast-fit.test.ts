import { describe, expect, it } from 'vitest';
import {
  TEMPLATE_BODY_MAX,
  inboxSubjectFor,
  validateTemplateForm,
  type TemplateFormValues,
} from '../../features/notifications/lib/template-display';

const VALID: TemplateFormValues = {
  name: 'Locker expiry warning',
  title: 'Your locker is about to expire',
  body: 'Please collect your items.',
  subject: '',
  channel: 'push',
  category: 'operational',
};

describe('template message limit', () => {
  it('matches the 1000 character limit a broadcast enforces', () => {
    expect(TEMPLATE_BODY_MAX).toBe(1000);
  });

  it('accepts a message of exactly 1000 characters', () => {
    expect(validateTemplateForm({ ...VALID, body: 'a'.repeat(1000) }).body).toBeUndefined();
  });

  it('rejects a message over 1000 characters, so the template can always be broadcast', () => {
    expect(validateTemplateForm({ ...VALID, body: 'a'.repeat(1001) }).body).toBe('The message can be at most 1000 characters.');
  });

  it('measures the message after trimming, as the server does', () => {
    expect(validateTemplateForm({ ...VALID, body: '  ' + 'a'.repeat(1000) + '  ' }).body).toBeUndefined();
  });
});

describe('inboxSubjectFor', () => {
  it('uses the typed subject when there is one', () => {
    expect(inboxSubjectFor('Heads up', 'Your locker')).toEqual({ text: 'Heads up', fromTitle: false });
  });

  it('falls back to the title when no subject was typed, as a broadcast does', () => {
    expect(inboxSubjectFor(null, 'Your locker')).toEqual({ text: 'Your locker', fromTitle: true });
  });

  it('has no subject while both subject and title are empty', () => {
    expect(inboxSubjectFor(null, '')).toEqual({ text: '', fromTitle: false });
  });
});
