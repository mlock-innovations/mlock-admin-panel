'use client';

import { useState, type FormEvent } from 'react';
import { Tag } from 'lucide-react';
import SlideOver from '@/components/overlay/SlideOver';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Field } from '@/components/shared/Field';
import FilterChips, { type ChipOption } from '@/components/shared/FilterChips';
import IconTile from '@/components/shared/IconTile';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createCoupon } from '../api/coupons.api';
import {
  buildCreatePayload,
  describeCouponPreview,
  emptyCouponForm,
  hasErrors,
  validateCouponForm,
  type CouponDiscountType,
  type CouponFormErrors,
  type CouponFormField,
  type CouponFormValues,
} from '../lib/coupon-form';

const CREATE_COUPON_FORM_ID = 'create-coupon-form';

const DISCOUNT_TYPE_OPTIONS: ChipOption<CouponDiscountType>[] = [
  { value: 'flat', label: 'Flat amount (₹)' },
  { value: 'percentage', label: 'Percentage (%)' },
];

interface CreateCouponPanelProps {
  onClose: () => void;
  onCreated: () => void;
}

function fieldId(field: CouponFormField): string {
  return `coupon-${field}`;
}

export function CreateCouponPanel({ onClose, onCreated }: CreateCouponPanelProps) {
  const [values, setValues] = useState<CouponFormValues>(() => emptyCouponForm(new Date()));
  const [errors, setErrors] = useState<CouponFormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');

  const preview = describeCouponPreview(values);
  const percentage = values.discountType === 'percentage';

  // Problems are shown only after the first Create press, then kept up to date as the admin fixes them.
  function change<K extends CouponFormField>(field: K, value: CouponFormValues[K]) {
    const next: CouponFormValues = { ...values, [field]: value };
    setValues(next);
    if (submitted) setErrors(validateCouponForm(next, new Date()));
  }

  function a11y(field: CouponFormField) {
    return {
      id: fieldId(field),
      'aria-invalid': errors[field] !== undefined,
      'aria-describedby': errors[field] !== undefined ? `${fieldId(field)}-error` : undefined,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSubmitted(true);
    const found = validateCouponForm(values, new Date());
    setErrors(found);
    if (hasErrors(found)) return;

    setSaving(true);
    setServerError('');
    try {
      await createCoupon(buildCreatePayload(values));
      onCreated();
      onClose();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Failed to create the coupon');
      setSaving(false);
    }
  }

  return (
    <SlideOver
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
      title="Create coupon"
      subtitle="Add a discount code customers can apply to a booking"
      size="wide"
      leading={<IconTile icon={Tag} tone="info" size={44} />}
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form={CREATE_COUPON_FORM_ID} disabled={saving}>
            {saving ? 'Creating…' : 'Create coupon'}
          </Button>
        </div>
      }
    >
      <form id={CREATE_COUPON_FORM_ID} noValidate onSubmit={(event) => void handleSubmit(event)} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          {serverError ? <ErrorBanner message={serverError} /> : null}

          <Field id={fieldId('code')} label="Coupon code" error={errors.code} hint="Letters, numbers, - and _ only.">
            <Input
              {...a11y('code')}
              value={values.code}
              onChange={(event) => change('code', event.target.value.toUpperCase())}
              placeholder="e.g. SAVE20"
              autoComplete="off"
              className="font-mono font-semibold tracking-wide"
            />
          </Field>

          <Field id={fieldId('description')} label="Description (optional)" error={errors.description}>
            <Input {...a11y('description')} value={values.description} onChange={(event) => change('description', event.target.value)} placeholder="A short note about this coupon" />
          </Field>

          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground">Discount type</p>
            <FilterChips ariaLabel="Discount type" options={DISCOUNT_TYPE_OPTIONS} value={values.discountType} onChange={(type) => change('discountType', type)} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id={fieldId('discountValue')} label={percentage ? 'Percentage (%)' : 'Amount (₹)'} error={errors.discountValue}>
              <Input
                {...a11y('discountValue')}
                value={values.discountValue}
                onChange={(event) => change('discountValue', event.target.value)}
                inputMode={percentage ? 'numeric' : 'decimal'}
                placeholder={percentage ? 'e.g. 20' : 'e.g. 50'}
              />
            </Field>
            {percentage ? (
              <Field id={fieldId('maxDiscount')} label="Maximum discount, ₹ (optional)" error={errors.maxDiscount} hint="Leave blank for no cap.">
                <Input {...a11y('maxDiscount')} value={values.maxDiscount} onChange={(event) => change('maxDiscount', event.target.value)} inputMode="decimal" placeholder="e.g. 100" />
              </Field>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id={fieldId('minBooking')} label="Minimum booking, ₹ (optional)" error={errors.minBooking} hint="Leave blank for no minimum.">
              <Input {...a11y('minBooking')} value={values.minBooking} onChange={(event) => change('minBooking', event.target.value)} inputMode="decimal" placeholder="e.g. 200" />
            </Field>
            <Field id={fieldId('maxUsesPerUser')} label="Uses per customer" error={errors.maxUsesPerUser}>
              <Input {...a11y('maxUsesPerUser')} value={values.maxUsesPerUser} onChange={(event) => change('maxUsesPerUser', event.target.value)} inputMode="numeric" placeholder="e.g. 1" />
            </Field>
          </div>

          <Field id={fieldId('maxUses')} label="Total uses (optional)" error={errors.maxUses} hint="Leave blank for unlimited.">
            <Input {...a11y('maxUses')} value={values.maxUses} onChange={(event) => change('maxUses', event.target.value)} inputMode="numeric" placeholder="Leave empty for unlimited" />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id={fieldId('validFrom')} label="Valid from" error={errors.validFrom}>
              <Input {...a11y('validFrom')} type="datetime-local" value={values.validFrom} onChange={(event) => change('validFrom', event.target.value)} />
            </Field>
            <Field id={fieldId('validUntil')} label="Valid until (optional)" error={errors.validUntil}>
              <Input {...a11y('validUntil')} type="datetime-local" value={values.validUntil} onChange={(event) => change('validUntil', event.target.value)} />
            </Field>
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground">Customers always pay at least ₹1. A coupon can&apos;t make a booking completely free.</p>
        </div>

        <aside className="lg:sticky lg:top-0 lg:self-start" aria-label="Coupon preview">
          <div className="rounded-2xl border border-[var(--c-success-border)] bg-[var(--c-success-bg)] p-4">
            <p className="text-xs text-muted-foreground">Preview</p>
            {preview ? (
              <>
                <div className="mt-2 font-mono text-xl font-bold tracking-wider text-[var(--c-success)]">{preview.code}</div>
                <div className="mt-1 text-sm font-semibold text-foreground">{preview.headline}</div>
                <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                  {preview.details.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">Enter a code and a discount to see how this coupon will read.</p>
            )}
          </div>
        </aside>
      </form>
    </SlideOver>
  );
}
