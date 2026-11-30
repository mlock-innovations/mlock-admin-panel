import { describe, expect, it } from 'vitest';
import {
  EMPTY_BROADCAST_FORM,
  audienceDescription,
  audienceLabel,
  buildBroadcastPayload,
  hasBroadcastErrors,
  prefillFromTemplate,
  reachLabel,
  validateBroadcastForm,
  type BroadcastFormValues,
  type PickedUser,
} from '../../features/notifications/lib/broadcast-form';

const ANA: PickedUser = { id: '11111111-1111-4111-8111-111111111111', name: 'Ana', phone: '+91 90000 00001' };
const BEN: PickedUser = { id: '22222222-2222-4222-8222-222222222222', name: 'Ben', phone: '+91 90000 00002' };

const VALID: BroadcastFormValues = {
  ...EMPTY_BROADCAST_FORM,
  title: 'New feature available',
  body: 'Try the new locker map.',
};

function manyUsers(count: number): PickedUser[] {
  return Array.from({ length: count }, (_, index) => ({ id: `id-${index}`, name: 'User', phone: 'phone' }));
}

describe('EMPTY_BROADCAST_FORM', () => {
  it('starts as an empty push message to nobody in particular', () => {
    expect(EMPTY_BROADCAST_FORM).toEqual({ channel: 'push', audience: 'all', title: '', subject: '', body: '', users: [], station: null });
  });
});

describe('validateBroadcastForm', () => {
  it('accepts a complete push form', () => {
    const errors = validateBroadcastForm(VALID);
    expect(errors).toEqual({});
    expect(hasBroadcastErrors(errors)).toBe(false);
  });

  it('asks for the title and the message when they are empty or only spaces', () => {
    const errors = validateBroadcastForm({ ...VALID, title: '  ', body: '' });
    expect(errors.title).toBe('Enter a title.');
    expect(errors.body).toBe('Enter the message.');
    expect(hasBroadcastErrors(errors)).toBe(true);
  });

  it('enforces the same limits as the server, after trimming', () => {
    expect(validateBroadcastForm({ ...VALID, title: 'a'.repeat(255) }).title).toBeUndefined();
    expect(validateBroadcastForm({ ...VALID, title: 'a'.repeat(256) }).title).toBe('The title can be at most 255 characters.');
    expect(validateBroadcastForm({ ...VALID, body: ' ' + 'a'.repeat(1000) + ' ' }).body).toBeUndefined();
    expect(validateBroadcastForm({ ...VALID, body: 'a'.repeat(1001) }).body).toBe('The message can be at most 1000 characters.');
  });

  it('checks the subject length only for email', () => {
    const longSubject = 'a'.repeat(256);
    expect(validateBroadcastForm({ ...VALID, channel: 'email', subject: longSubject }).subject).toBe('The subject can be at most 255 characters.');
    expect(validateBroadcastForm({ ...VALID, channel: 'push', subject: longSubject }).subject).toBeUndefined();
  });

  it('needs at least one person for a specific audience, and only then', () => {
    expect(validateBroadcastForm({ ...VALID, audience: 'specific', users: [] }).users).toBe('Choose at least one person.');
    expect(validateBroadcastForm({ ...VALID, audience: 'specific', users: [ANA] }).users).toBeUndefined();
    expect(validateBroadcastForm({ ...VALID, audience: 'all', users: [] }).users).toBeUndefined();
  });

  it('allows at most 1000 people for a specific audience', () => {
    expect(validateBroadcastForm({ ...VALID, audience: 'specific', users: manyUsers(1000) }).users).toBeUndefined();
    expect(validateBroadcastForm({ ...VALID, audience: 'specific', users: manyUsers(1001) }).users).toBe('You can choose at most 1000 people.');
  });
});

describe('buildBroadcastPayload', () => {
  it('trims the text and leaves out subject and userIds for a push to everyone', () => {
    const payload = buildBroadcastPayload({ ...VALID, title: '  Hello  ', body: '  World  ' });
    expect(payload).toEqual({ title: 'Hello', body: 'World', channel: 'push', audience: 'all' });
    expect(payload).not.toHaveProperty('subject');
    expect(payload).not.toHaveProperty('userIds');
  });

  it('sends a typed subject for email and leaves it out when blank', () => {
    expect(buildBroadcastPayload({ ...VALID, channel: 'email', subject: '  Big news  ' })).toMatchObject({ channel: 'email', subject: 'Big news' });
    expect(buildBroadcastPayload({ ...VALID, channel: 'email', subject: '   ' })).not.toHaveProperty('subject');
  });

  it('never sends a subject for push, even if one was typed before switching', () => {
    expect(buildBroadcastPayload({ ...VALID, channel: 'push', subject: 'Typed earlier' })).not.toHaveProperty('subject');
  });

  it('sends each chosen person once for a specific audience', () => {
    const payload = buildBroadcastPayload({ ...VALID, audience: 'specific', users: [ANA, BEN, ANA] });
    expect(payload.audience).toBe('specific');
    expect(payload.userIds).toEqual([ANA.id, BEN.id]);
  });

  it('sends no userIds when the audience is not specific, even if people were picked earlier', () => {
    expect(buildBroadcastPayload({ ...VALID, audience: 'active_bookings', users: [ANA] })).not.toHaveProperty('userIds');
  });
});

describe('wording', () => {
  it('names each audience and describes it', () => {
    expect(audienceLabel('all')).toBe('All users');
    expect(audienceLabel('active_bookings')).toBe('Active bookings');
    expect(audienceLabel('specific')).toBe('Specific people');
    expect(audienceDescription('all')).toBe('Every registered user');
    expect(audienceDescription('active_bookings')).toBe('Users with a booking in progress');
    expect(audienceDescription('specific')).toBe('People you pick by name or phone');
  });

  it('counts devices for push and email addresses for email', () => {
    expect(reachLabel('push', 1)).toBe('1 device');
    expect(reachLabel('push', 412)).toBe('412 devices');
    expect(reachLabel('push', 0)).toBe('0 devices');
    expect(reachLabel('email', 1)).toBe('1 email address');
    expect(reachLabel('email', 2)).toBe('2 email addresses');
  });

  it('groups large numbers the Indian way', () => {
    expect(reachLabel('push', 1234567)).toBe('12,34,567 devices');
  });
});

describe('prefillFromTemplate', () => {
  it('copies title, message and subject, and keeps email as email', () => {
    expect(prefillFromTemplate({ title: 'T', body: 'B', channel: 'email', subject: 'S' })).toEqual({
      title: 'T',
      body: 'B',
      channel: 'email',
      subject: 'S',
    });
  });

  it('uses push for push and for any channel the form does not offer', () => {
    expect(prefillFromTemplate({ title: 'T', body: 'B', channel: 'push', subject: null }).channel).toBe('push');
    expect(prefillFromTemplate({ title: 'T', body: 'B', channel: 'sms', subject: null }).channel).toBe('push');
  });

  it('turns a missing subject into an empty string', () => {
    expect(prefillFromTemplate({ title: 'T', body: 'B', channel: 'email', subject: null }).subject).toBe('');
    expect(prefillFromTemplate({ title: 'T', body: 'B', channel: 'email' }).subject).toBe('');
  });
});

const KOTHI = { id: 'st-1', name: 'Vijay Nagar', city: 'Indore', label: 'Vijay Nagar, Indore' };

describe('station audience', () => {
  it('needs a station for the station audience, and only then', () => {
    expect(validateBroadcastForm({ ...VALID, audience: 'station_bookings', station: null }).station).toBe('Choose a station.');
    expect(validateBroadcastForm({ ...VALID, audience: 'station_bookings', station: KOTHI }).station).toBeUndefined();
    expect(validateBroadcastForm({ ...VALID, audience: 'all', station: null }).station).toBeUndefined();
  });

  it('sends the station id, and no user ids, for the station audience', () => {
    const payload = buildBroadcastPayload({ ...VALID, audience: 'station_bookings', station: KOTHI, users: [ANA] });
    expect(payload).toEqual({ title: 'New feature available', body: 'Try the new locker map.', channel: 'push', audience: 'station_bookings', stationId: 'st-1' });
  });

  it('sends no station id for any other audience, even if a station was picked earlier', () => {
    for (const audience of ['all', 'active_bookings', 'specific'] as const) {
      expect(buildBroadcastPayload({ ...VALID, audience, station: KOTHI, users: [ANA] })).not.toHaveProperty('stationId');
    }
  });

  it('names and describes the station audience', () => {
    expect(audienceLabel('station_bookings')).toBe('A station');
    expect(audienceDescription('station_bookings')).toBe('Users with a booking in progress at one station');
  });
});
