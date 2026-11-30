export type TemplateTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';
export type TemplateChannel = 'push' | 'email';
export type TemplateCategory = 'operational' | 'marketing' | 'alert' | 'offer';

export const TEMPLATE_NAME_MAX = 100;
export const TEMPLATE_TITLE_MAX = 255;
export const TEMPLATE_SUBJECT_MAX = 255;
// A broadcast rejects messages over 1000 characters, so a template must not exceed it either.
export const TEMPLATE_BODY_MAX = 1000;

const CATEGORY_TONES: Record<TemplateCategory, TemplateTone> = {
  operational: 'info',
  marketing: 'neutral',
  alert: 'warning',
  offer: 'success',
};

function capitalise(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function isKnownCategory(value: string): value is TemplateCategory {
  return Object.prototype.hasOwnProperty.call(CATEGORY_TONES, value);
}

export function templateCategoryLabel(category: string): string {
  if (category === '') return 'Unknown';
  return capitalise(category);
}

export function templateCategoryTone(category: string): TemplateTone {
  return isKnownCategory(category) ? CATEGORY_TONES[category] : 'neutral';
}

export function templateCountLabel(count: number): string {
  return count === 1 ? '1 template' : `${count} templates`;
}

export interface TemplateFormValues {
  name: string;
  title: string;
  body: string;
  subject: string;
  channel: TemplateChannel;
  category: TemplateCategory;
}

export interface TemplateFormErrors {
  name?: string;
  title?: string;
  body?: string;
  subject?: string;
}

export interface TemplateInput {
  name: string;
  title: string;
  body: string;
  subject: string | null;
  channel: TemplateChannel;
  category: TemplateCategory;
}

export function validateTemplateForm(values: TemplateFormValues): TemplateFormErrors {
  const errors: TemplateFormErrors = {};
  const name = values.name.trim();
  const title = values.title.trim();
  const body = values.body.trim();
  const subject = values.subject.trim();

  if (name === '') errors.name = 'Enter a template name.';
  else if (name.length > TEMPLATE_NAME_MAX) errors.name = `The name can be at most ${TEMPLATE_NAME_MAX} characters.`;

  if (title === '') errors.title = 'Enter a title.';
  else if (title.length > TEMPLATE_TITLE_MAX) errors.title = `The title can be at most ${TEMPLATE_TITLE_MAX} characters.`;

  if (body === '') errors.body = 'Enter the message.';
  else if (body.length > TEMPLATE_BODY_MAX) errors.body = `The message can be at most ${TEMPLATE_BODY_MAX} characters.`;

  if (values.channel === 'email' && subject.length > TEMPLATE_SUBJECT_MAX) {
    errors.subject = `The subject can be at most ${TEMPLATE_SUBJECT_MAX} characters.`;
  }

  return errors;
}

export function hasFormErrors(errors: TemplateFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function normaliseTemplateForm(values: TemplateFormValues): TemplateInput {
  const subject = values.channel === 'email' ? values.subject.trim() : '';
  return {
    name: values.name.trim(),
    title: values.title.trim(),
    body: values.body.trim(),
    subject: subject === '' ? null : subject,
    channel: values.channel,
    category: values.category,
  };
}

export const TEMPLATE_CATEGORIES: readonly TemplateCategory[] = ['operational', 'marketing', 'alert', 'offer'];

export type TemplateCategoryFilter = 'all' | TemplateCategory;

export interface TemplateCategoryChip {
  value: TemplateCategoryFilter;
  label: string;
  count: number;
}

// The filter chips above the list: "All" first, then each category that has templates.
// The selected category stays visible even at zero, so the chip never vanishes under the user.
export function buildTemplateCategoryChips(
  templates: ReadonlyArray<{ category: string }>,
  selected: TemplateCategoryFilter,
): TemplateCategoryChip[] {
  const chips: TemplateCategoryChip[] = [{ value: 'all', label: 'All', count: templates.length }];
  for (const category of TEMPLATE_CATEGORIES) {
    const count = templates.filter((template) => template.category === category).length;
    if (count > 0 || category === selected) {
      chips.push({ value: category, label: templateCategoryLabel(category), count });
    }
  }
  return chips;
}

export function filterTemplatesByCategory<T extends { category: string }>(
  templates: readonly T[],
  filter: TemplateCategoryFilter,
): T[] {
  if (filter === 'all') return [...templates];
  return templates.filter((template) => template.category === filter);
}

export interface TemplateLike {
  name: string;
  title: string;
  body: string;
  subject?: string | null;
  channel: string;
  category: string;
}

const COPY_SUFFIX = ' (copy)';

// Form values for "Duplicate". Returns null when the form cannot recreate the template
// (a channel other than push/email, or a category it does not know), so the screen can hide the button.
export function duplicateFormValues(template: TemplateLike): TemplateFormValues | null {
  if (template.channel !== 'push' && template.channel !== 'email') return null;
  const category = template.category;
  if (!isKnownCategory(category)) return null;
  const channel: TemplateChannel = template.channel === 'email' ? 'email' : 'push';
  const room = TEMPLATE_NAME_MAX - COPY_SUFFIX.length;
  return {
    name: template.name.slice(0, room) + COPY_SUFFIX,
    title: template.title,
    body: template.body,
    subject: template.subject ?? '',
    channel,
    category,
  };
}

export const EMPTY_TEMPLATE_FORM: TemplateFormValues = {
  name: '',
  title: '',
  body: '',
  subject: '',
  channel: 'push',
  category: 'operational',
};

export type TemplatePreview =
  | { kind: 'push'; title: string; body: string }
  | { kind: 'email'; subject: string | null; title: string; body: string };

// What the preview panel shows while the form is being filled in. Only what is known to be sent:
// The four fields a preview needs. A template form and a broadcast form both have them.
export type PreviewInput = Pick<TemplateFormValues, 'title' | 'body' | 'subject' | 'channel'>;

// push shows title and message; email shows the title as its heading and the message, plus the subject only if one was typed.
export function buildTemplatePreview(values: PreviewInput): TemplatePreview {
  const body = values.body.trim();
  if (values.channel === 'email') {
    const subject = values.subject.trim();
    return { kind: 'email', subject: subject === '' ? null : subject, title: values.title.trim(), body };
  }
  return { kind: 'push', title: values.title.trim(), body };
}

// The subject line a recipient sees in their inbox. A broadcast with no subject uses the title.
export function inboxSubjectFor(subject: string | null, title: string): { text: string; fromTitle: boolean } {
  const typed = subject?.trim() ?? '';
  if (typed !== '') return { text: typed, fromTitle: false };
  const fallback = title.trim();
  return { text: fallback, fromTitle: fallback !== '' };
}
