import { describe, expect, it } from 'vitest';
import {
  describeRecipient,
  notificationChannelLabel,
  notificationChannelTone,
  notificationReference,
  notificationStatusLabel,
  notificationStatusTone,
  previewText,
  readLabel,
} from '../../features/notifications/lib/notification-display';

describe('channel and status display', () => {
  it('gives each channel a label and a tone', () => {
    expect(notificationChannelLabel('push')).toBe('Push');
    expect(notificationChannelLabel('email')).toBe('Email');
    expect(notificationChannelLabel('sms')).toBe('SMS');
    expect(notificationChannelTone('push')).toBe('info');
    expect(notificationChannelTone('email')).toBe('warning');
    expect(notificationChannelTone('sms')).toBe('neutral');
  });

  it('copes with a channel it has never seen', () => {
    expect(notificationChannelLabel('whatsapp')).toBe('Whatsapp');
    expect(notificationChannelTone('whatsapp')).toBe('neutral');
    expect(notificationChannelLabel('')).toBe('Unknown');
  });

  it('gives each status a label and a tone', () => {
    expect(notificationStatusLabel('sent')).toBe('Sent');
    expect(notificationStatusLabel('delivered')).toBe('Delivered');
    expect(notificationStatusLabel('failed')).toBe('Failed');
    expect(notificationStatusTone('sent')).toBe('info');
    expect(notificationStatusTone('delivered')).toBe('success');
    expect(notificationStatusTone('failed')).toBe('danger');
    expect(notificationStatusTone('whatever')).toBe('neutral');
    expect(notificationStatusLabel('')).toBe('Unknown');
  });
});

describe('describeRecipient', () => {
  it('shows name with phone underneath', () => {
    expect(describeRecipient('Asha Rao', '+919876543210')).toEqual({ primary: 'Asha Rao', secondary: '+919876543210' });
  });
  it('shows the phone alone when there is no name', () => {
    expect(describeRecipient(null, '+919876543210')).toEqual({ primary: '+919876543210', secondary: null });
    expect(describeRecipient('  ', '+919876543210')).toEqual({ primary: '+919876543210', secondary: null });
  });
  it('shows the name alone when there is no phone', () => {
    expect(describeRecipient('Asha Rao', null)).toEqual({ primary: 'Asha Rao', secondary: null });
  });
  it('says so when the user has neither', () => {
    expect(describeRecipient(null, null)).toEqual({ primary: 'Unknown user', secondary: null });
  });
});

describe('previewText', () => {
  it('collapses line breaks and extra spaces', () => {
    expect(previewText('Hello\n\n  there   friend')).toBe('Hello there friend');
  });
  it('cuts long text with an ellipsis and leaves short text alone', () => {
    expect(previewText('abcdefghij', 5)).toBe('abcd…');
    expect(previewText('abcde', 5)).toBe('abcde');
    expect(previewText('')).toBe('');
  });
});

describe('readLabel', () => {
  it('says Read once there is a read time', () => {
    expect(readLabel('2026-10-14T10:00:00Z')).toBe('Read');
  });
  it('says Unread without a read time', () => {
    expect(readLabel(null)).toBe('Unread');
  });
});

describe('notificationReference', () => {
  it('links only booking references that have an id', () => {
    expect(notificationReference('booking', 'b-1')).toEqual({ kind: 'booking', id: 'b-1' });
  });
  it('does not guess a link for anything else', () => {
    expect(notificationReference('overtime', 'b-1')).toBeNull();
    expect(notificationReference('booking', null)).toBeNull();
    expect(notificationReference(null, 'b-1')).toBeNull();
    expect(notificationReference(null, null)).toBeNull();
  });
});
