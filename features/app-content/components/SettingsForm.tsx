'use client';

import { useState } from 'react';
import { Field } from '@/components/shared/Field';
import SectionCard from '@/components/shared/SectionCard';
import { Input } from '@/components/ui/input';
import { useCan } from '@/lib/use-can';
import type { AppSettings } from '../types/app-content.types';
import { dirtyKeys, fieldFor, groupKeys, settingsPayload, validateSettings, type SettingKey, type SettingsGroup } from '../lib/settings-form';
import { SaveBar } from './SaveBar';

interface SettingsFormProps {
  settings: AppSettings;
  groups: readonly SettingsGroup[];
  saveLabel: string;
  onSave: (payload: Partial<AppSettings>) => Promise<void>;
}

const INPUT_MODE = { phone: 'tel', email: 'email', url: 'url' } as const;

// One tab of settings: titled sections of fields and a save bar. What you type is kept as a draft on top of the
// saved values, so a refresh of the page data never wipes it.
export function SettingsForm({ settings, groups, saveLabel, onSave }: SettingsFormProps) {
  const keys = groupKeys(groups);
  const canChange = useCan('app-content.change');
  const [draft, setDraft] = useState<Partial<AppSettings>>({});
  const [touched, setTouched] = useState<readonly SettingKey[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const form: AppSettings = { ...settings, ...draft };
  const errors = validateSettings(form, keys);
  const dirty = dirtyKeys(form, settings, keys).length > 0;

  function change(key: SettingKey, value: string) {
    setDraft((d) => ({ ...d, [key]: value }));
    setSaved(false);
    setError('');
  }

  function touch(key: SettingKey) {
    setTouched((t) => (t.includes(key) ? t : [...t, key]));
  }

  function discard() {
    setDraft({});
    setTouched([]);
    setSaved(false);
    setError('');
  }

  async function save() {
    if (Object.keys(errors).length > 0) {
      setTouched(keys);
      setError('Fix the highlighted fields to save.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(settingsPayload(form, keys));
      setDraft({});
      setTouched([]);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save. Try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <SectionCard key={group.id} title={group.title}>
          <p className="mb-3 text-xs text-muted-foreground">{group.description}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {group.keys.map((key) => {
              const field = fieldFor(key);
              const id = 'setting-' + key;
              const shown = touched.includes(key) ? errors[key] : undefined;
              return (
                <Field key={key} id={id} label={field.label} error={shown} hint={field.hint}>
                  <Input
                    id={id}
                    value={form[key]}
                    placeholder={field.placeholder}
                    inputMode={INPUT_MODE[field.kind]}
                    autoComplete="off"
                    disabled={!canChange}
                    aria-invalid={shown !== undefined}
                    aria-describedby={shown ? id + '-error' : undefined}
                    onChange={(e) => change(key, e.target.value)}
                    onBlur={() => touch(key)}
                  />
                </Field>
              );
            })}
          </div>
        </SectionCard>
      ))}
      <SaveBar canChange={canChange} dirty={dirty} saving={saving} saved={saved} error={error} saveLabel={saveLabel} onSave={() => void save()} onDiscard={discard} />
    </div>
  );
}
