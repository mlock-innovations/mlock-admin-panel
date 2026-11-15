'use client';

import { useEffect, useState } from 'react';
import { Field } from '@/components/shared/Field';
import SectionCard from '@/components/shared/SectionCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useCan } from '@/lib/use-can';
import { useBillingSettings } from '../hooks/useBillingSettings';
import { billingFormDirty, validateBillingForm, type BillingFormErrors } from '../lib/billing-form';

// The two timing rules that apply at every station: the grace before overtime starts, and the free
// window after checkout to take things out and close the door. Both are live. After a save the
// fields show what the server really stored.
export function BillingTimingCard() {
  const { data, loading, error: loadError, save, refresh } = useBillingSettings();
  const canChange = useCan('pricing.change');
  const [grace, setGrace] = useState('');
  const [door, setDoor] = useState('');
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data) {
      setGrace(String(data.settings.overtimeGraceMinutes));
      setDoor(String(data.settings.doorCloseFreeMinutes));
    }
  }, [data]);

  if (loading) return <Skeleton className="h-56 w-full" />;

  if (!data) {
    return (
      <SectionCard title="Billing timing">
        <p role="alert" className="text-sm text-destructive">
          {loadError || 'Could not load billing timing.'}
        </p>
        <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => void refresh()}>
          Try again
        </Button>
      </SectionCard>
    );
  }

  const input = { grace, door };
  const result = validateBillingForm(input, data.limits);
  const errors: BillingFormErrors = touched && !result.ok ? result.errors : {};
  const dirty = billingFormDirty(data.settings, input);

  async function handleSave() {
    setTouched(true);
    if (!result.ok) return;
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      await save(result.value);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save. Try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SectionCard title="Billing timing">
      <p className="mb-3 text-xs text-muted-foreground">Applies to all stations, from the next checkout.</p>
      <div className="grid gap-4">
        <Field
          id="billing-grace"
          label="Overtime grace (minutes)"
          error={errors.grace}
          hint={`Minutes after a booking ends before overtime starts (0 = no grace). Default ${data.defaults.overtimeGraceMinutes}.`}
        >
          <Input
            id="billing-grace"
            inputMode="numeric"
            autoComplete="off"
            value={grace}
            onChange={(e) => {
              setGrace(e.target.value);
              setSaved(false);
            }}
            disabled={!canChange}
            aria-invalid={errors.grace !== undefined}
            aria-describedby={errors.grace ? 'billing-grace-error' : undefined}
          />
        </Field>
        <Field
          id="billing-door"
          label="Door-close free window (minutes)"
          error={errors.door}
          hint={`Free minutes after checkout before door charges and an alert begin. Default ${data.defaults.doorCloseFreeMinutes}.`}
        >
          <Input
            id="billing-door"
            inputMode="numeric"
            autoComplete="off"
            value={door}
            onChange={(e) => {
              setDoor(e.target.value);
              setSaved(false);
            }}
            disabled={!canChange}
            aria-invalid={errors.door !== undefined}
            aria-describedby={errors.door ? 'billing-door-error' : undefined}
          />
        </Field>
      </div>

      {error ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex items-center gap-3">
        {canChange ? (
          <Button type="button" onClick={() => void handleSave()} disabled={saving || !dirty}>
            {saving ? 'Saving…' : 'Save billing timing'}
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">Your role can view these settings but not change them.</p>
        )}
        {saved && !dirty ? (
          <span role="status" className="text-sm text-muted-foreground">
            Saved
          </span>
        ) : null}
      </div>
    </SectionCard>
  );
}
