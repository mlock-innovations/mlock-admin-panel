'use client';

import { useState, type FormEvent } from 'react';
import SlideOver from '@/components/overlay/SlideOver';
import FilterChips, { type ChipOption } from '@/components/shared/FilterChips';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/shared/Field';
import type { TemplateActionResult } from '../hooks/useTemplates';
import {
  TEMPLATE_BODY_MAX,
  TEMPLATE_CATEGORIES,
  hasFormErrors,
  normaliseTemplateForm,
  templateCategoryLabel,
  templateCategoryTone,
  validateTemplateForm,
  type TemplateCategory,
  type TemplateChannel,
  type TemplateFormErrors,
  type TemplateFormValues,
  type TemplateInput,
} from '../lib/template-display';
import { TemplatePreview } from './TemplatePreview';

const CHANNEL_OPTIONS: ChipOption<TemplateChannel>[] = [
  { value: 'push', label: 'Push' },
  { value: 'email', label: 'Email' },
];

const CATEGORY_OPTIONS: ChipOption<TemplateCategory>[] = TEMPLATE_CATEGORIES.map((category) => ({
  value: category,
  label: templateCategoryLabel(category),
  tone: templateCategoryTone(category),
}));

const TEXTAREA_CLASS =
  'min-h-32 w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30';

const FORM_ID = 'template-form';

type TextField = 'name' | 'title' | 'body' | 'subject';

interface TemplateFormSheetProps {
  initial: TemplateFormValues;
  subtitle?: string;
  onSubmit: (input: TemplateInput) => Promise<TemplateActionResult>;
  onClose: () => void;
}

export function TemplateFormSheet({ initial, subtitle, onSubmit, onClose }: TemplateFormSheetProps) {
  const [values, setValues] = useState<TemplateFormValues>(initial);
  const [errors, setErrors] = useState<TemplateFormErrors>({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  function clearError(field: TextField) {
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function updateText(field: TextField, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
    clearError(field);
  }

  function updateChannel(channel: TemplateChannel) {
    setValues((prev) => ({ ...prev, channel }));
    clearError('subject');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const found = validateTemplateForm(values);
    setErrors(found);
    setServerError('');
    if (hasFormErrors(found)) return;

    setSaving(true);
    const result = await onSubmit(normaliseTemplateForm(values));
    setSaving(false);

    if (result.ok) {
      onClose();
      return;
    }
    if (result.code === 'TEMPLATE_NAME_EXISTS') {
      setErrors((prev) => ({ ...prev, name: result.message }));
    } else {
      setServerError(result.message);
    }
  }

  return (
    <SlideOver
      open
      size="wide"
      bare
      onOpenChange={(next) => {
        if (!next && !saving) onClose();
      }}
      title="New template"
      subtitle={subtitle ?? 'Save a message you send often, then reuse it in a broadcast.'}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form={FORM_ID} disabled={saving}>
            {saving ? 'Saving…' : 'Save template'}
          </Button>
        </>
      }
    >
      <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,1fr)_380px] md:grid-rows-[minmax(0,1fr)] md:overflow-hidden">
        <div className="p-5 md:min-h-0 md:overflow-y-auto">
          <form id={FORM_ID} onSubmit={(event) => void handleSubmit(event)} className="space-y-5" noValidate>
            {serverError ? (
              <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {serverError}
              </p>
            ) : null}

            <Field id="template-name" label="Template name" error={errors.name} hint="Only you and your team see this. It must be unique.">
              <Input
                id="template-name"
                autoComplete="off"
                value={values.name}
                placeholder="e.g. Locker expiry warning"
                onChange={(event) => updateText('name', event.target.value)}
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? 'template-name-error' : undefined}
              />
            </Field>

            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground">Channel</p>
              <FilterChips ariaLabel="Channel" options={CHANNEL_OPTIONS} value={values.channel} onChange={updateChannel} />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground">Category</p>
              <FilterChips
                ariaLabel="Category"
                options={CATEGORY_OPTIONS}
                value={values.category}
                onChange={(category) => setValues((prev) => ({ ...prev, category }))}
              />
            </div>

            <Field id="template-title" label="Title" error={errors.title}>
              <Input
                id="template-title"
                autoComplete="off"
                value={values.title}
                placeholder="e.g. Your locker is about to expire"
                onChange={(event) => updateText('title', event.target.value)}
                aria-invalid={errors.title ? true : undefined}
                aria-describedby={errors.title ? 'template-title-error' : undefined}
              />
            </Field>

            {values.channel === 'email' ? (
              <Field
                id="template-subject"
                label="Email subject (optional)"
                error={errors.subject}
                hint="If left empty, the title is used as the subject."
              >
                <Input
                  id="template-subject"
                  autoComplete="off"
                  value={values.subject}
                  placeholder="e.g. Your booking is confirmed"
                  onChange={(event) => updateText('subject', event.target.value)}
                  aria-invalid={errors.subject ? true : undefined}
                  aria-describedby={errors.subject ? 'template-subject-error' : undefined}
                />
              </Field>
            ) : null}

            <Field id="template-body" label="Message" error={errors.body} hint={`${values.body.length} / ${TEMPLATE_BODY_MAX} characters`}>
              <textarea
                id="template-body"
                value={values.body}
                placeholder="Write the message people will receive"
                onChange={(event) => updateText('body', event.target.value)}
                className={TEXTAREA_CLASS}
                aria-invalid={errors.body ? true : undefined}
                aria-describedby={errors.body ? 'template-body-error' : undefined}
              />
            </Field>
          </form>
        </div>

        <aside className="border-t border-border bg-muted/30 p-5 md:min-h-0 md:overflow-y-auto md:border-l md:border-t-0">
          <TemplatePreview values={values} />
        </aside>
      </div>
    </SlideOver>
  );
}
