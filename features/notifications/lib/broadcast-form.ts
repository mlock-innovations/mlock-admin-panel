export type BroadcastChannel = 'push' | 'email';
export type BroadcastAudience = 'all' | 'active_bookings' | 'specific' | 'station_bookings';

// These limits mirror the backend's admin broadcast route.
export const BROADCAST_TITLE_MAX = 255;
export const BROADCAST_SUBJECT_MAX = 255;
export const BROADCAST_BODY_MAX = 1000;
export const BROADCAST_USERS_MAX = 1000;

export interface PickedUser {
  id: string;
  name: string;
  phone: string;
}

export interface PickedStation {
  id: string;
  name: string;
  city: string;
  /** The exact text the person picked, including any id added to tell look-alike stations apart. */
  label: string;
}

export interface BroadcastFormValues {
  channel: BroadcastChannel;
  audience: BroadcastAudience;
  title: string;
  subject: string;
  body: string;
  users: PickedUser[];
  station: PickedStation | null;
}

export const EMPTY_BROADCAST_FORM: BroadcastFormValues = {
  channel: 'push',
  audience: 'all',
  title: '',
  subject: '',
  body: '',
  users: [],
  station: null,
};

export interface BroadcastFormErrors {
  title?: string;
  subject?: string;
  body?: string;
  users?: string;
  station?: string;
}

export interface BroadcastRequest {
  title: string;
  body: string;
  channel: BroadcastChannel;
  audience: BroadcastAudience;
  subject?: string;
  userIds?: string[];
  stationId?: string;
}

export function validateBroadcastForm(values: BroadcastFormValues): BroadcastFormErrors {
  const errors: BroadcastFormErrors = {};
  const title = values.title.trim();
  const body = values.body.trim();
  const subject = values.subject.trim();

  if (title === '') errors.title = 'Enter a title.';
  else if (title.length > BROADCAST_TITLE_MAX) errors.title = `The title can be at most ${BROADCAST_TITLE_MAX} characters.`;

  if (body === '') errors.body = 'Enter the message.';
  else if (body.length > BROADCAST_BODY_MAX) errors.body = `The message can be at most ${BROADCAST_BODY_MAX} characters.`;

  if (values.channel === 'email' && subject.length > BROADCAST_SUBJECT_MAX) {
    errors.subject = `The subject can be at most ${BROADCAST_SUBJECT_MAX} characters.`;
  }

  if (values.audience === 'specific') {
    if (values.users.length === 0) errors.users = 'Choose at least one person.';
    else if (values.users.length > BROADCAST_USERS_MAX) errors.users = `You can choose at most ${BROADCAST_USERS_MAX} people.`;
  }

  if (values.audience === 'station_bookings' && values.station === null) {
    errors.station = 'Choose a station.';
  }

  return errors;
}

export function hasBroadcastErrors(errors: BroadcastFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

// The request the backend expects. The subject goes only with email and only when typed
// (the backend then uses the title); userIds go only with a specific audience, each person once.
export function buildBroadcastPayload(values: BroadcastFormValues): BroadcastRequest {
  const payload: BroadcastRequest = {
    title: values.title.trim(),
    body: values.body.trim(),
    channel: values.channel,
    audience: values.audience,
  };
  if (values.channel === 'email') {
    const subject = values.subject.trim();
    if (subject !== '') payload.subject = subject;
  }
  if (values.audience === 'specific') {
    payload.userIds = [...new Set(values.users.map((user) => user.id))];
  }
  if (values.audience === 'station_bookings' && values.station !== null) {
    payload.stationId = values.station.id;
  }
  return payload;
}

const AUDIENCE_LABELS: Record<BroadcastAudience, string> = {
  all: 'All users',
  active_bookings: 'Active bookings',
  specific: 'Specific people',
  station_bookings: 'A station',
};

const AUDIENCE_DESCRIPTIONS: Record<BroadcastAudience, string> = {
  all: 'Every registered user',
  active_bookings: 'Users with a booking in progress',
  specific: 'People you pick by name or phone',
  station_bookings: 'Users with a booking in progress at one station',
};

export function audienceLabel(audience: BroadcastAudience): string {
  return AUDIENCE_LABELS[audience];
}

export function audienceDescription(audience: BroadcastAudience): string {
  return AUDIENCE_DESCRIPTIONS[audience];
}

// Push is counted in devices (one person can have several); email in addresses.
export function reachLabel(channel: BroadcastChannel, count: number): string {
  const formatted = new Intl.NumberFormat('en-IN').format(count);
  const noun =
    channel === 'push'
      ? count === 1 ? 'device' : 'devices'
      : count === 1 ? 'email address' : 'email addresses';
  return `${formatted} ${noun}`;
}

export type BroadcastPrefill = Pick<BroadcastFormValues, 'title' | 'body' | 'channel' | 'subject'>;

interface TemplateSource {
  title: string;
  body: string;
  channel: string;
  subject?: string | null;
}

// Fills the Broadcast form from a saved template. A channel the form does not offer becomes push.
export function prefillFromTemplate(template: TemplateSource): BroadcastPrefill {
  return {
    title: template.title,
    body: template.body,
    channel: template.channel === 'email' ? 'email' : 'push',
    subject: template.subject ?? '',
  };
}
