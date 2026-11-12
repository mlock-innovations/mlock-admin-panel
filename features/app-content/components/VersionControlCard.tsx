'use client';

import { useState } from 'react';
import { Field } from '@/components/shared/Field';
import SectionCard from '@/components/shared/SectionCard';
import ToneTag from '@/components/shared/ToneTag';
import { Input } from '@/components/ui/input';
import { useCan } from '@/lib/use-can';
import type { VersionPolicy } from '../types/app-content.types';
import { blocksMoreUsers, checkVersionPolicy, policyDirty, trimPolicy } from '../lib/version-form';
import { SaveBar } from './SaveBar';

interface VersionControlCardProps {
  policy: VersionPolicy;
  onSave: (payload: VersionPolicy) => Promise<void>;
}

export function VersionControlCard({ policy, onSave }: VersionControlCardProps) {
  const canChange = useCan('app-content.change');
  const [draft, setDraft] = useState<Partial<VersionPolicy>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);

  const form: VersionPolicy = { ...policy, ...draft };
  const trimmed = trimPolicy(form);
  const dirty = policyDirty(form, policy);

  function change(field: keyof VersionPolicy, value: string) {
    setDraft((d) => ({ ...d, [field]: value }));
    setSaved(false);
    setError('');
    setConfirming(false);
  }

  function discard() {
    setDraft({});
    setSaved(false);
    setError('');
    setConfirming(false);
  }

  async function save() {
    const problem = checkVersionPolicy(trimmed);
    if (problem) {
      setError(problem);
      setConfirming(false);
      return;
    }
    // Raising the minimum locks customers out, so it needs a second click.
    if (blocksMoreUsers(trimmed, policy) && !confirming) {
      setConfirming(true);
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(trimmed);
      setDraft({});
      setSaved(true);
      setConfirming(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save. Try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <SectionCard title="Live right now">
        <dl className="grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-xs text-muted-foreground">Minimum supported</dt>
            <dd className="mt-1 flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
              {policy.minVersion || 'Not set'}
              {policy.minVersion ? <ToneTag tone="warning">Older apps are blocked</ToneTag> : <ToneTag tone="neutral">Nobody is blocked</ToneTag>}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Latest released</dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">{policy.latestVersion || 'Not set'}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Update button</dt>
            <dd className="mt-1">
              {policy.playStoreUrl ? <ToneTag tone="success">Opens your Play Store page</ToneTag> : <ToneTag tone="neutral">Uses the built-in link</ToneTag>}
            </dd>
          </div>
        </dl>
      </SectionCard>

      <SectionCard title="Android version rules">
        <p className="mb-3 text-xs text-muted-foreground">
          Apps older than the minimum version are blocked and shown an &quot;Update required&quot; screen. Leave the minimum empty to block nobody.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="version-min" label="Minimum supported version" hint="Older builds are blocked within 30 seconds.">
            <Input id="version-min" value={form.minVersion} placeholder="e.g. 1.2.0" autoComplete="off" disabled={!canChange} onChange={(e) => change('minVersion', e.target.value)} />
          </Field>
          <Field id="version-latest" label="Latest released version" hint="What is live on the Play Store. The minimum cannot be higher than this.">
            <Input id="version-latest" value={form.latestVersion} placeholder="e.g. 1.3.0" autoComplete="off" disabled={!canChange} onChange={(e) => change('latestVersion', e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <Field id="version-store" label="Play Store link" hint='Opened by the "Update now" button. If empty, the app falls back to its own Play Store page.'>
              <Input
                id="version-store"
                value={form.playStoreUrl}
                placeholder="https://play.google.com/store/apps/details?id=in.mlock.app"
                inputMode="url"
                autoComplete="off"
                disabled={!canChange}
                onChange={(e) => change('playStoreUrl', e.target.value)}
              />
            </Field>
          </div>
        </div>
      </SectionCard>

      {confirming ? (
        <div role="alert" className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-foreground">
          Every Android app below <strong>{trimmed.minVersion}</strong> will stop working within 30 seconds and show the update screen. Make sure {trimmed.minVersion} is already live on the Play Store.
        </div>
      ) : null}

      <SaveBar
        canChange={canChange}
        dirty={dirty}
        saving={saving}
        saved={saved}
        error={error}
        saveLabel={confirming ? 'Confirm and block older apps' : 'Save version rules'}
        onSave={() => void save()}
        onDiscard={discard}
      />
    </div>
  );
}
