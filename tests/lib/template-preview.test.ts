import { describe, expect, it } from 'vitest';
import { buildTemplatePreview, type TemplateFormValues } from '../../features/notifications/lib/template-display';

const BASE: TemplateFormValues = {
  name: 'Locker expiry warning',
  title: 'Your locker is about to expire',
  body: 'Please collect your items.',
  subject: '',
  channel: 'push',
  category: 'operational',
};

describe('buildTemplatePreview', () => {
  it('shows the title and message for push', () => {
    expect(buildTemplatePreview(BASE)).toEqual({
      kind: 'push',
      title: 'Your locker is about to expire',
      body: 'Please collect your items.',
    });
  });

  it('never carries a subject into a push preview', () => {
    const preview = buildTemplatePreview({ ...BASE, channel: 'push', subject: 'Typed before switching' });
    expect(preview).toEqual({ kind: 'push', title: BASE.title, body: BASE.body });
  });

  it('shows the subject and message for email when a subject was typed', () => {
    expect(buildTemplatePreview({ ...BASE, channel: 'email', subject: '  Heads up  ' })).toEqual({
      kind: 'email',
      subject: 'Heads up',
      title: 'Your locker is about to expire',
      body: 'Please collect your items.',
    });
  });

  it('has no subject for email when it is blank or only spaces', () => {
    expect(buildTemplatePreview({ ...BASE, channel: 'email', subject: '' })).toEqual({
      kind: 'email',
      subject: null,
      title: BASE.title,
      body: BASE.body,
    });
    expect(buildTemplatePreview({ ...BASE, channel: 'email', subject: '   ' })).toMatchObject({ subject: null });
  });

  it('trims the text but keeps line breaks inside the message', () => {
    const preview = buildTemplatePreview({ ...BASE, title: '  Hello  ', body: '  Line one\nLine two  ' });
    expect(preview).toEqual({ kind: 'push', title: 'Hello', body: 'Line one\nLine two' });
  });

  it('shows the title as the heading of an email, trimmed', () => {
    expect(buildTemplatePreview({ ...BASE, channel: 'email', title: '  Request Refund  ' })).toMatchObject({
      kind: 'email',
      title: 'Request Refund',
    });
  });

  it('gives empty text while the form is still empty', () => {
    expect(buildTemplatePreview({ ...BASE, title: '', body: '' })).toEqual({ kind: 'push', title: '', body: '' });
  });
});
