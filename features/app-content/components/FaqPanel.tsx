'use client';

import { useState } from 'react';
import { Field } from '@/components/shared/Field';
import SlideOver from '@/components/overlay/SlideOver';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { AppFaq, FaqPayload } from '../types/app-content.types';
import { FAQ_LIMITS, faqToPayload, trimFaq, validateFaq } from '../lib/faq-form';

interface FaqPanelProps {
  faq: AppFaq | null; // null = adding a new FAQ
  onClose: () => void;
  onSave: (payload: FaqPayload) => Promise<void>;
}

const EMPTY: FaqPayload = { questionEn: '', answerEn: '', questionHi: '', answerHi: '', isActive: true };
const TEXTAREA_CLASS =
  'min-h-28 w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

// The add / edit panel for one FAQ. The parent gives it a key per FAQ, so it always starts from that FAQ's saved text.
export function FaqPanel({ faq, onClose, onSave }: FaqPanelProps) {
  const [form, setForm] = useState<FaqPayload>(faq ? faqToPayload(faq) : EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function set<K extends keyof FaqPayload>(field: K, value: FaqPayload[K]) {
    setForm((f) => ({ ...f, [field]: value }));
    setError('');
  }

  async function submit() {
    const problem = validateFaq(form);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(trimFaq(form));
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the FAQ. Try again.');
      setSaving(false);
    }
  }

  const footer = (
    <>
      {error ? (
        <span role="alert" className="mr-auto text-sm text-destructive">
          {error}
        </span>
      ) : null}
      <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
        Cancel
      </Button>
      <Button type="button" onClick={() => void submit()} disabled={saving}>
        {saving ? 'Saving…' : faq ? 'Save changes' : 'Add FAQ'}
      </Button>
    </>
  );

  return (
    <SlideOver
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
      title={faq ? 'Edit FAQ' : 'New FAQ'}
      subtitle="Shown in the Help section of the mobile app."
      footer={footer}
    >
      <div className="space-y-4">
        <Field id="faq-question-en" label="Question (English)" hint={form.questionEn.trim().length + ' of ' + FAQ_LIMITS.questionMax + ' characters'}>
          <Input id="faq-question-en" value={form.questionEn} placeholder="e.g. How do I book a locker?" autoComplete="off" onChange={(e) => set('questionEn', e.target.value)} />
        </Field>
        <Field id="faq-answer-en" label="Answer (English)" hint={form.answerEn.trim().length + ' of ' + FAQ_LIMITS.answerMax + ' characters'}>
          <textarea id="faq-answer-en" className={TEXTAREA_CLASS} value={form.answerEn} onChange={(e) => set('answerEn', e.target.value)} />
        </Field>

        <div className="border-t border-border pt-4">
          <h4 className="text-sm font-semibold text-foreground">Hindi (optional)</h4>
          <p className="mt-1 text-xs text-muted-foreground">If you fill one Hindi field, fill both. Hindi users see English when Hindi is empty.</p>
        </div>
        <Field id="faq-question-hi" label="Question (Hindi)">
          <Input id="faq-question-hi" value={form.questionHi} autoComplete="off" onChange={(e) => set('questionHi', e.target.value)} />
        </Field>
        <Field id="faq-answer-hi" label="Answer (Hindi)">
          <textarea id="faq-answer-hi" className={TEXTAREA_CLASS} value={form.answerHi} onChange={(e) => set('answerHi', e.target.value)} />
        </Field>

        <div className="space-y-1.5 border-t border-border pt-4">
          <p className="text-xs text-muted-foreground">Visibility</p>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant={form.isActive ? 'default' : 'outline'} aria-pressed={form.isActive} onClick={() => set('isActive', true)}>
              Visible in the app
            </Button>
            <Button type="button" size="sm" variant={form.isActive ? 'outline' : 'default'} aria-pressed={!form.isActive} onClick={() => set('isActive', false)}>
              Hidden
            </Button>
          </div>
        </div>
      </div>
    </SlideOver>
  );
}
