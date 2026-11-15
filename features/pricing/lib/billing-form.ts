import type { BillingSettings, BillingSettingsData } from '../types/pricing.types';

export interface BillingFormInput {
  grace: string;
  door: string;
}

export interface BillingFormErrors {
  grace?: string;
  door?: string;
}

export type BillingFormResult = { ok: true; value: BillingSettings } | { ok: false; errors: BillingFormErrors };

type BillingLimits = BillingSettingsData['limits'];
type MinutesCheck = { ok: true; minutes: number } | { ok: false; error: string };

const WHOLE_NUMBER = /^\d+$/;

function checkMinutes(label: string, raw: string, limits: BillingLimits): MinutesCheck {
  const text = raw.trim();
  if (!WHOLE_NUMBER.test(text)) return { ok: false, error: `${label} must be a whole number of minutes` };
  const minutes = Number(text);
  if (minutes < limits.minMinutes || minutes > limits.maxMinutes) {
    return { ok: false, error: `${label} must be between ${limits.minMinutes} and ${limits.maxMinutes} minutes` };
  }
  return { ok: true, minutes };
}

/** Checks both timing fields against the limits the server reports and returns the settings to save. */
export function validateBillingForm(input: BillingFormInput, limits: BillingLimits): BillingFormResult {
  const grace = checkMinutes('Overtime grace', input.grace, limits);
  const door = checkMinutes('Door-close free window', input.door, limits);
  if (grace.ok && door.ok) {
    return { ok: true, value: { overtimeGraceMinutes: grace.minutes, doorCloseFreeMinutes: door.minutes } };
  }
  const errors: BillingFormErrors = {};
  if (!grace.ok) errors.grace = grace.error;
  if (!door.ok) errors.door = door.error;
  return { ok: false, errors };
}

/** True when what is typed differs from what is saved, so Save should be available. */
export function billingFormDirty(settings: BillingSettings, input: BillingFormInput): boolean {
  return input.grace.trim() !== String(settings.overtimeGraceMinutes) || input.door.trim() !== String(settings.doorCloseFreeMinutes);
}
