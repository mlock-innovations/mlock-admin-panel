'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCreateLocker } from '@/features/lockers/hooks/useCreateLocker';
import { EMPTY_LOCKER_FORM, validateLockerForm, type LockerFormValues } from '../../lib/locker-form';
import { LOCKER_SIZE_OPTIONS, type LockerSize } from '../../lib/locker-sizes';

interface AddLockerFormProps {
  stationId: string;
  onCreated: () => void;
  onCancel: () => void;
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}

export function AddLockerForm({ stationId, onCreated, onCancel }: AddLockerFormProps) {
  const { createLoading, createError, createLocker } = useCreateLocker();
  const [form, setForm] = useState<LockerFormValues>(EMPTY_LOCKER_FORM);
  const [validationError, setValidationError] = useState('');

  function setField<K extends keyof LockerFormValues>(key: K, value: LockerFormValues[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = validateLockerForm(form);
    if (problem) {
      setValidationError(problem);
      return;
    }
    setValidationError('');
    const result = await createLocker({
      stationId,
      lockerNumber: form.lockerNumber.trim(),
      rowPosition: Number(form.rowPosition),
      columnPosition: Number(form.columnPosition),
      size: form.size,
      heightCm: Number(form.heightCm),
      widthCm: Number(form.widthCm),
      depthCm: Number(form.depthCm),
    });
    if (result) {
      setForm(EMPTY_LOCKER_FORM);
      onCreated();
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-3">
      {validationError ? <ErrorBanner message={validationError} /> : null}
      {createError ? <ErrorBanner message={createError} /> : null}

      <div className="grid grid-cols-2 gap-3">
        <Field id="locker-number" label="Locker number">
          <Input id="locker-number" value={form.lockerNumber} placeholder="e.g. L04" onChange={(event) => setField('lockerNumber', event.target.value)} />
        </Field>
        <Field id="locker-size" label="Size">
          <select
            id="locker-size"
            value={form.size}
            onChange={(event) => setField('size', event.target.value as LockerSize)}
            className="h-9 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {LOCKER_SIZE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
        <Field id="locker-row" label="Row">
          <Input id="locker-row" type="number" min={1} value={form.rowPosition} placeholder="e.g. 1" onChange={(event) => setField('rowPosition', event.target.value)} />
        </Field>
        <Field id="locker-column" label="Column">
          <Input id="locker-column" type="number" min={1} value={form.columnPosition} placeholder="e.g. 1" onChange={(event) => setField('columnPosition', event.target.value)} />
        </Field>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Field id="locker-height" label="Height (cm)">
          <Input id="locker-height" type="number" min={1} value={form.heightCm} placeholder="e.g. 30" onChange={(event) => setField('heightCm', event.target.value)} />
        </Field>
        <Field id="locker-width" label="Width (cm)">
          <Input id="locker-width" type="number" min={1} value={form.widthCm} placeholder="e.g. 30" onChange={(event) => setField('widthCm', event.target.value)} />
        </Field>
        <Field id="locker-depth" label="Depth (cm)">
          <Input id="locker-depth" type="number" min={1} value={form.depthCm} placeholder="e.g. 30" onChange={(event) => setField('depthCm', event.target.value)} />
        </Field>
      </div>

      <p className="text-xs text-muted-foreground">New lockers start in {'\u201C'}maintenance{'\u201D'} status until ESP32 hardware is paired.</p>

      <div className="flex gap-2">
        <Button type="submit" disabled={createLoading}>
          {createLoading ? 'Creating\u2026' : 'Create locker'}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={createLoading}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
