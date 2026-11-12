import { describe, expect, it } from 'vitest';
import {
  hasFormErrors,
  normaliseTemplateForm,
  templateCategoryLabel,
  templateCategoryTone,
  templateCountLabel,
  validateTemplateForm,
  type TemplateFormValues,
} from '../../features/notifications/lib/template-display';

const VALID_PUSH: TemplateFormValues = {
  name: 'Locker expiry warning',
  title: 'Your locker is about to expire',
  body: 'Please collect your items.',
  subject: '',
  channel: 'push',
  category: 'operational',
};

describe('category display', () => {
  it('gives each category a label and a tone', () => {
    expect(templateCategoryLabel('operational')).toBe('Operational');
    expect(templateCategoryLabel('marketing')).toBe('Marketing');
    expect(templateCategoryLabel('alert')).toBe('Alert');
    expect(templateCategoryLabel('offer')).toBe('Offer');
    expect(templateCategoryTone('operational')).toBe('info');
    expect(templateCategoryTone('marketing')).toBe('neutral');
    expect(templateCategoryTone('alert')).toBe('warning');
    expect(templateCategoryTone('offer')).toBe('success');
  });

  it('copes with a category it has never seen', () => {
    expect(templateCategoryLabel('seasonal')).toBe('Seasonal');
    expect(templateCategoryTone('seasonal')).toBe('neutral');
    expect(templateCategoryLabel('')).toBe('Unknown');
  });
});

describe('templateCountLabel', () => {
  it('uses the singular only for one', () => {
    expect(templateCountLabel(0)).toBe('0 templates');
    expect(templateCountLabel(1)).toBe('1 template');
    expect(templateCountLabel(12)).toBe('12 templates');
  });
});

describe('validateTemplateForm', () => {
  it('accepts a complete form', () => {
    const errors = validateTemplateForm(VALID_PUSH);
    expect(errors).toEqual({});
    expect(hasFormErrors(errors)).toBe(false);
  });

  it('asks for the name, title and message when they are empty or only spaces', () => {
    const errors = validateTemplateForm({ ...VALID_PUSH, name: '   ', title: '', body: ' \n ' });
    expect(errors.name).toBe('Enter a template name.');
    expect(errors.title).toBe('Enter a title.');
    expect(errors.body).toBe('Enter the message.');
    expect(hasFormErrors(errors)).toBe(true);
  });

  it('rejects a name over 100 characters and a title over 255, as the server would', () => {
    expect(validateTemplateForm({ ...VALID_PUSH, name: 'a'.repeat(100) }).name).toBeUndefined();
    expect(validateTemplateForm({ ...VALID_PUSH, name: 'a'.repeat(101) }).name).toBe('The name can be at most 100 characters.');
    expect(validateTemplateForm({ ...VALID_PUSH, title: 'a'.repeat(255) }).title).toBeUndefined();
    expect(validateTemplateForm({ ...VALID_PUSH, title: 'a'.repeat(256) }).title).toBe('The title can be at most 255 characters.');
  });

  it('checks the subject length only for email', () => {
    const longSubject = 'a'.repeat(256);
    expect(validateTemplateForm({ ...VALID_PUSH, channel: 'email', subject: longSubject }).subject).toBe(
      'The subject can be at most 255 characters.',
    );
    expect(validateTemplateForm({ ...VALID_PUSH, channel: 'push', subject: longSubject }).subject).toBeUndefined();
  });
});

describe('normaliseTemplateForm', () => {
  it('trims the text fields', () => {
    const input = normaliseTemplateForm({ ...VALID_PUSH, name: '  Name  ', title: ' Title ', body: '  Body\n' });
    expect(input.name).toBe('Name');
    expect(input.title).toBe('Title');
    expect(input.body).toBe('Body');
  });

  it('sends no subject for push, even if one was typed earlier', () => {
    expect(normaliseTemplateForm({ ...VALID_PUSH, channel: 'push', subject: 'Typed before switching' }).subject).toBeNull();
  });

  it('sends the trimmed subject for email, or null when it is blank', () => {
    expect(normaliseTemplateForm({ ...VALID_PUSH, channel: 'email', subject: '  Hello  ' }).subject).toBe('Hello');
    expect(normaliseTemplateForm({ ...VALID_PUSH, channel: 'email', subject: '   ' }).subject).toBeNull();
  });

  it('keeps channel and category as chosen', () => {
    const input = normaliseTemplateForm({ ...VALID_PUSH, channel: 'email', category: 'offer' });
    expect(input.channel).toBe('email');
    expect(input.category).toBe('offer');
  });
});
