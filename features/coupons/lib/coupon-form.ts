// ─── Create coupon form logic ─────────────────────────────────────────────────
// Pure rules for the "Create coupon" panel: the empty form, one message per
// field, the conversion from typed rupees to paise, the payload sent to the
// server and the live preview. The panel adds the layout. No React, no network,
// so it can be tested directly. The backend enforces the same rules; this tells
// the admin before they submit.

import { describeCouponRules } from './coupon-rules';
import type { CreateCouponPayload } from '../types/coupon.types';

export type CouponDiscountType = 'flat' | 'percentage';

/** Everything the admin types, as text. Money fields are in rupees, converted to paise on submit. */
export interface CouponFormValues {
  code: string;
  description: string;
  discountType: CouponDiscountType;
  /** Rupees for a flat coupon, a whole percentage for a percentage coupon. */
  discountValue: string;
  /** Rupees. Only used by percentage coupons. */
  maxDiscount: string;
  /** Rupees. */
  minBooking: string;
  /** Blank means unlimited. */
  maxUses: string;
  maxUsesPerUser: string;
  /** Local date and time in the form a datetime-local field uses, e.g. "2026-10-18T19:02". */
  validFrom: string;
  validUntil: string;
}

export type CouponFormField = keyof CouponFormValues;
export type CouponFormErrors = Partial<Record<CouponFormField, string>>;

const MONEY_RE = /^\d+(\.\d{1,2})?$/;
const INT_RE = /^\d+$/;
const CODE_RE = /^[A-Z0-9_-]+$/;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** A date in local time as "2026-10-18T07:02", the format a datetime-local field expects. */
export function toLocalInputValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function emptyCouponForm(now: Date): CouponFormValues {
  return {
    code: '',
    description: '',
    discountType: 'flat',
    discountValue: '',
    maxDiscount: '',
    minBooking: '',
    maxUses: '',
    maxUsesPerUser: '1',
    validFrom: toLocalInputValue(now),
    validUntil: '',
  };
}

/** Typed rupees ("19.9") to whole paise (1990), without floating-point rounding. Expects text that already passed validation. */
export function rupeesToPaise(text: string): number {
  const [whole = '0', fraction = ''] = text.trim().split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0').slice(0, 2));
}

/** One message per field that has a problem. An empty object means the form is valid. */
export function validateCouponForm(values: CouponFormValues, now: Date): CouponFormErrors {
  const errors: CouponFormErrors = {};

  const code = values.code.trim().toUpperCase();
  if (code.length < 3 || code.length > 50) errors.code = 'Use 3 to 50 characters.';
  else if (!CODE_RE.test(code)) errors.code = 'Use only letters, numbers, - and _ (no spaces).';

  const value = values.discountValue.trim();
  if (values.discountType === 'percentage') {
    const percent = Number(value);
    if (!INT_RE.test(value) || percent < 1 || percent > 100) errors.discountValue = 'Enter a whole number from 1 to 100.';
    const cap = values.maxDiscount.trim();
    if (cap !== '' && (!MONEY_RE.test(cap) || rupeesToPaise(cap) <= 0)) {
      errors.maxDiscount = 'Enter an amount in rupees above ₹0, or leave blank for no cap.';
    }
  } else if (!MONEY_RE.test(value) || rupeesToPaise(value) <= 0) {
    errors.discountValue = 'Enter an amount above ₹0, with at most 2 decimals.';
  }

  const min = values.minBooking.trim();
  if (min !== '' && !MONEY_RE.test(min)) errors.minBooking = 'Enter an amount in rupees (0 or more).';

  const perUser = values.maxUsesPerUser.trim();
  if (perUser !== '' && (!INT_RE.test(perUser) || Number(perUser) < 1)) errors.maxUsesPerUser = 'Enter a whole number, at least 1.';

  const total = values.maxUses.trim();
  if (total !== '' && (!INT_RE.test(total) || Number(total) < 1)) {
    errors.maxUses = 'Enter a whole number, at least 1, or leave blank for unlimited.';
  }

  const from = values.validFrom === '' ? Number.NaN : new Date(values.validFrom).getTime();
  if (values.validFrom === '') errors.validFrom = 'Choose when the coupon starts.';
  else if (Number.isNaN(from)) errors.validFrom = 'Enter a valid start date.';

  if (values.validUntil !== '') {
    const until = new Date(values.validUntil).getTime();
    if (Number.isNaN(until)) errors.validUntil = 'Enter a valid end date.';
    else if (!Number.isNaN(from) && until <= from) errors.validUntil = 'Must be after the start date.';
    else if (until <= now.getTime()) errors.validUntil = 'Must be in the future.';
  }

  return errors;
}

export function hasErrors(errors: CouponFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

/** The body sent to the server. Call only after validateCouponForm returned no errors. */
export function buildCreatePayload(values: CouponFormValues): CreateCouponPayload {
  const percentage = values.discountType === 'percentage';
  const description = values.description.trim();
  const cap = values.maxDiscount.trim();
  const total = values.maxUses.trim();

  return {
    code: values.code.trim().toUpperCase(),
    discountType: values.discountType,
    discountValue: percentage ? Number.parseInt(values.discountValue, 10) : rupeesToPaise(values.discountValue),
    minBookingPaise: values.minBooking.trim() === '' ? 0 : rupeesToPaise(values.minBooking),
    maxUsesPerUser: Number.parseInt(values.maxUsesPerUser, 10) || 1,
    validFrom: new Date(values.validFrom).toISOString(),
    ...(description !== '' ? { description } : {}),
    ...(percentage && cap !== '' ? { maxDiscountPaise: rupeesToPaise(cap) } : {}),
    ...(total !== '' ? { maxUses: Number.parseInt(total, 10) } : {}),
    ...(values.validUntil !== '' ? { validUntil: new Date(values.validUntil).toISOString() } : {}),
  };
}

export interface CouponPreview {
  code: string;
  headline: string;
  details: string[];
}

function isValidDate(text: string): boolean {
  return text !== '' && !Number.isNaN(new Date(text).getTime());
}

/** How the coupon will read once saved. Null until there is a code and a discount to show. */
export function describeCouponPreview(values: CouponFormValues): CouponPreview | null {
  const code = values.code.trim().toUpperCase();
  const value = values.discountValue.trim();
  if (code === '' || value === '') return null;

  const cap = values.maxDiscount.trim();
  const headline = values.discountType === 'flat' ? `₹${value} off` : `${value}% off${cap !== '' ? ` (max ₹${cap})` : ''}`;

  const min = values.minBooking.trim();
  const perUser = Number.parseInt(values.maxUsesPerUser, 10);
  const total = Number.parseInt(values.maxUses, 10);

  const details = describeCouponRules({
    minBookingPaise: MONEY_RE.test(min) ? rupeesToPaise(min) : 0,
    maxUsesPerUser: Number.isFinite(perUser) && perUser > 0 ? perUser : 1,
    maxUses: Number.isFinite(total) && total > 0 ? total : null,
    validFrom: isValidDate(values.validFrom) ? values.validFrom : null,
    validUntil: isValidDate(values.validUntil) ? values.validUntil : null,
  });

  return { code, headline, details };
}
