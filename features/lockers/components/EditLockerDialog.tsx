'use client';

import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { TONE_TEXT } from '@/components/shared/tone';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  LOCKER_SIZES,
  buildLockerPatch,
  formFromLocker,
  hasErrors,
  hasPatchChanges,
  sizeOptionLabel,
  validateLockerForm,
  type EditableLocker,
  type LockerFieldKey,
  type LockerFormValues,
  type LockerPatch,
} from '../lib/locker-form';

interface EditLockerDialogProps {
  locker: EditableLocker;
  loading: boolean;
  error: string;
  /** Sends only the changed fields. Resolves true when the save worked. */
  onSave: (patch: LockerPatch) => Promise<boolean>;
  onClose: () => void;
}

const POSITION_FIELDS = [
  { field: 'rowPosition', label: 'Row' },
  { field: 'columnPosition', label: 'Column' },
] as const;

const DIMENSION_FIELDS = [
  { field: 'heightCm', label: 'Height (cm)' },
  { field: 'widthCm', label: 'Width (cm)' },
  { field: 'depthCm', label: 'Depth (cm)' },
] as const;

function Field({ id, label, error, children }: { id: string; label: string; error: string | undefined; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs" style={{ color: TONE_TEXT.danger }}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

// Edits a locker's details. Mount it only while it should be open: it starts from the locker's
// current values every time. Only the fields that changed are sent.
export function EditLockerDialog({ locker, loading, error, onSave, onClose }: EditLockerDialogProps) {
  const [values, setValues] = useState<LockerFormValues>(() => formFromLocker(locker));
  const [attempted, setAttempted] = useState(false);
  const inFlight = useRef(false);
  const baseId = useId();

  const errors = validateLockerForm(values, locker);
  const invalid = hasErrors(errors);
  const dirty = !invalid && hasPatchChanges(buildLockerPatch(values, locker));

  const fieldId = (field: LockerFieldKey): string => `${baseId}-${field}`;
  const shown = (field: LockerFieldKey): string | undefined => (attempted ? errors[field] : undefined);
  const setField = (field: LockerFieldKey, value: string): void => setValues((previous) => ({ ...previous, [field]: value }));

  function handleOpenChange(next: boolean) {
    if (loading) return;
    if (!next) onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // A second submit while one is running must never save twice.
    if (inFlight.current) return;
    setAttempted(true);
    if (invalid) return;
    const patch = buildLockerPatch(values, locker);
    if (!hasPatchChanges(patch)) {
      onClose();
      return;
    }
    inFlight.current = true;
    try {
      const saved = await onSave(patch);
      if (saved) onClose();
    } finally {
      inFlight.current = false;
    }
  }

  function numberInput(field: LockerFieldKey, label: string) {
    return (
      <Field key={field} id={fieldId(field)} label={label} error={shown(field)}>
        <Input
          id={fieldId(field)}
          value={values[field]}
          onChange={(event) => setField(field, event.target.value)}
          inputMode="numeric"
          autoComplete="off"
          disabled={loading}
          aria-invalid={Boolean(shown(field))}
        />
      </Field>
    );
  }

  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Edit locker {locker.locker_number}</DialogTitle>
            <DialogDescription>Only the fields you change are saved.</DialogDescription>
          </DialogHeader>

          {attempted && error ? <ErrorBanner message={error} /> : null}

          <Field id={fieldId('lockerNumber')} label="Locker number" error={shown('lockerNumber')}>
            <Input
              id={fieldId('lockerNumber')}
              value={values.lockerNumber}
              onChange={(event) => setField('lockerNumber', event.target.value)}
              autoComplete="off"
              disabled={loading}
              aria-invalid={Boolean(shown('lockerNumber'))}
            />
          </Field>

          <Field id={fieldId('size')} label="Size" error={shown('size')}>
            <Select value={values.size} onValueChange={(value) => setField('size', value)} disabled={loading}>
              <SelectTrigger id={fieldId('size')} className="w-full" aria-invalid={Boolean(shown('size'))}>
                <SelectValue placeholder="Choose a size" />
              </SelectTrigger>
              <SelectContent>
                {LOCKER_SIZES.map((size) => (
                  <SelectItem key={size} value={size}>
                    {sizeOptionLabel(size)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <div className="grid grid-cols-2 gap-3">{POSITION_FIELDS.map(({ field, label }) => numberInput(field, label))}</div>
          <div className="grid grid-cols-3 gap-3">{DIMENSION_FIELDS.map(({ field, label }) => numberInput(field, label))}</div>

          <Field id={fieldId('esp32UnitId')} label="Hardware unit ID" error={shown('esp32UnitId')}>
            <Input
              id={fieldId('esp32UnitId')}
              value={values.esp32UnitId}
              onChange={(event) => setField('esp32UnitId', event.target.value)}
              autoComplete="off"
              disabled={loading}
              aria-invalid={Boolean(shown('esp32UnitId'))}
            />
            <p className="text-xs text-muted-foreground">Used to reach this locker&apos;s hardware. It can be changed but not removed.</p>
          </Field>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={loading} onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || (!invalid && !dirty)}>
              {loading ? 'Saving\u2026' : 'Save changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
