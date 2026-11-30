'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Field } from '@/components/shared/Field';
import IconTile from '@/components/shared/IconTile';
import ToneTag from '@/components/shared/ToneTag';
import type { Tone } from '@/components/shared/tone';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { describeTarget, initialForm, matchesRule, validatePriceForm, type PriceFormErrors, type PriceFormInput, type PriceFormValue } from '../lib/price-form';
import { formatPrice, ruleInEffect } from '../lib/pricing-matrix';
import type { CreateRulePayload, PriceTarget, PricingRule, UpdateRulePayload } from '../types/pricing.types';
import { sizeIcon } from './size-icons';

interface SizePriceEditorProps {
  target: PriceTarget;
  sizeLabel: string;
  rules: readonly PricingRule[];
  /** For a default price: how many stations take their price for this size from it. */
  stationsUsingDefault: number;
  /** Reports the valid values being typed (or null while the form is not valid), for the live comparison table. */
  onLive: (size: string, value: PriceFormValue | null) => void;
  /** Reports the outcome of an action, or an empty string when a new action starts. */
  onNotice: (message: string) => void;
  onCreate: (payload: CreateRulePayload) => Promise<void>;
  onUpdate: (ruleId: string, payload: UpdateRulePayload) => Promise<void>;
}

// One size's price at one place, as a card with its own form and its own Save. It starts from the saved
// price (or the default, when the station has none) and is rebuilt by its parent whenever that rule changes.
export function SizePriceEditor({ target, sizeLabel, rules, stationsUsingDefault, onLive, onNotice, onCreate, onUpdate }: SizePriceEditorProps) {
  const [form, setForm] = useState<PriceFormInput>(() => initialForm(rules, target));
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmStop, setConfirmStop] = useState(false);
  // Stops a fast double press from sending the same save twice.
  const busy = useRef(false);

  const isDefault = target.stationId === null;
  const ownRule = ruleInEffect(rules, target.stationId, target.size);
  const defaultRule = ruleInEffect(rules, null, target.size);
  const { subtitle } = describeTarget(rules, target, sizeLabel);

  const result = useMemo(() => validatePriceForm(form), [form]);
  const liveValue: PriceFormValue | null = result.ok ? result.value : null;
  useEffect(() => {
    onLive(target.size, liveValue);
  }, [onLive, target.size, liveValue]);

  const errors: PriceFormErrors = touched && !result.ok ? result.errors : {};
  const unchanged = ownRule !== null && result.ok && matchesRule(ownRule, result.value);

  const status: { tone: Tone; label: string } = ownRule
    ? isDefault
      ? { tone: 'info', label: 'Default price' }
      : { tone: 'warning', label: 'Own price' }
    : !isDefault && defaultRule
      ? { tone: 'neutral', label: 'Uses default' }
      : { tone: 'danger', label: 'Not sold' };

  const needsConfirm = isDefault || !defaultRule;
  const stopLabel = isDefault ? 'Stop selling this size' : defaultRule ? 'Use the default price' : 'Stop selling here';
  const saveLabel = ownRule ? 'Save changes' : isDefault ? 'Set default price' : 'Set own price';
  const stationWord = stationsUsingDefault === 1 ? '1 station uses' : `${stationsUsingDefault} stations use`;
  const confirmText = isDefault
    ? `${stationWord} this default and would stop selling ${sizeLabel} until each gets its own price. Stations with their own ${sizeLabel} price are not affected.`
    : `Customers will not be able to book ${sizeLabel} at ${target.stationName ?? 'this station'}.`;

  function change(field: keyof PriceFormInput, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function run(action: () => Promise<void>, doneMessage: string) {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setError('');
    onNotice('');
    try {
      await action();
      onNotice(doneMessage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save. Try again.');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  async function save() {
    setTouched(true);
    if (!result.ok) return;
    const value = result.value;
    await run(
      () => (ownRule ? onUpdate(ownRule.id, value) : onCreate({ stationId: target.stationId, size: target.size, ...value })),
      `${sizeLabel} price saved.`,
    );
  }

  async function stopSelling() {
    if (!ownRule) return;
    const doneMessage = isDefault || !defaultRule ? `${sizeLabel} is no longer sold${isDefault ? ' by default' : ' here'}.` : `${sizeLabel} now uses the default price.`;
    await run(() => onUpdate(ownRule.id, { isActive: false }), doneMessage);
  }

  return (
    <section aria-label={`${sizeLabel} price`} className="rounded-2xl border border-border bg-card p-4 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <IconTile icon={sizeIcon(target.size)} tone={status.tone === 'danger' ? 'danger' : 'info'} size={28} />
          <h3 className="text-sm font-semibold text-foreground">{sizeLabel}</h3>
        </div>
        <ToneTag tone={status.tone}>{status.label}</ToneTag>
      </div>
      {!isDefault && !ownRule ? <p className="mt-2 text-xs text-muted-foreground">{subtitle}</p> : null}

      <div className="mt-3 grid grid-cols-3 gap-3">
        <Field id={`${target.size}-price`} label="Price (₹/hour)" error={errors.price}>
          <Input
            id={`${target.size}-price`}
            inputMode="decimal"
            autoComplete="off"
            value={form.price}
            onChange={(e) => change('price', e.target.value)}
            aria-invalid={errors.price !== undefined}
            aria-describedby={errors.price ? `${target.size}-price-error` : undefined}
          />
        </Field>
        <Field id={`${target.size}-min`} label="Shortest (min)" error={errors.min}>
          <Input
            id={`${target.size}-min`}
            inputMode="numeric"
            autoComplete="off"
            value={form.min}
            onChange={(e) => change('min', e.target.value)}
            aria-invalid={errors.min !== undefined}
            aria-describedby={errors.min ? `${target.size}-min-error` : undefined}
          />
        </Field>
        <Field id={`${target.size}-max`} label="Longest (min)" error={errors.max}>
          <Input
            id={`${target.size}-max`}
            inputMode="numeric"
            autoComplete="off"
            value={form.max}
            onChange={(e) => change('max', e.target.value)}
            aria-invalid={errors.max !== undefined}
            aria-describedby={errors.max ? `${target.size}-max-error` : undefined}
          />
        </Field>
      </div>

      {error ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" onClick={() => void save()} disabled={saving || unchanged}>
          {saving ? 'Saving…' : saveLabel}
        </Button>
        {ownRule && !confirmStop ? (
          <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => (needsConfirm ? setConfirmStop(true) : void stopSelling())}>
            {stopLabel}
          </Button>
        ) : null}
        {!isDefault && ownRule && defaultRule && !confirmStop ? (
          <span className="text-xs text-muted-foreground">Default is {formatPrice(defaultRule.pricePerHourPaise)} per hour.</span>
        ) : null}
      </div>

      {confirmStop ? (
        <div className="mt-3 space-y-3 rounded-xl border border-border bg-muted/40 p-3">
          <p className="text-sm text-foreground">{confirmText}</p>
          <div className="flex gap-2">
            <Button type="button" variant="destructive" size="sm" disabled={saving} onClick={() => void stopSelling()}>
              Stop selling
            </Button>
            <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={() => setConfirmStop(false)}>
              Keep selling
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
