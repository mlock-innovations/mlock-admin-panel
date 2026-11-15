// ─── Locker edit form ─────────────────────────────────────────────────────────
// Pure logic for the "Edit locker" form: turning a locker into form values,
// checking them against the same rules the backend enforces, and working out
// which fields actually changed so only those are sent. No React, no network.

import { capitalise } from './locker-display';

export const LOCKER_SIZES = ['small', 'medium', 'large', 'phone'] as const;
export type LockerSize = (typeof LOCKER_SIZES)[number];

export const MAX_LOCKER_NUMBER_LENGTH = 20;
export const MAX_HARDWARE_ID_LENGTH = 100;

export function sizeOptionLabel(size: LockerSize): string {
  return size === 'phone' ? 'Phone locker' : capitalise(size);
}

/** The parts of a locker the form edits, as the backend returns them. */
export interface EditableLocker {
  locker_number: string;
  row_position: number | null;
  column_position: number | null;
  size: string | null;
  height_cm: number | null;
  width_cm: number | null;
  depth_cm: number | null;
  esp32_unit_id: string | null;
}

/** What the inputs hold. Everything is text while it is being typed. */
export interface LockerFormValues {
  lockerNumber: string;
  rowPosition: string;
  columnPosition: string;
  size: string;
  heightCm: string;
  widthCm: string;
  depthCm: string;
  esp32UnitId: string;
}

export type LockerFieldKey = keyof LockerFormValues;
export type LockerFormErrors = Partial<Record<LockerFieldKey, string>>;

/** Only the fields that changed. A missing field means "leave it as it is". */
export interface LockerPatch {
  lockerNumber?: string;
  rowPosition?: number;
  columnPosition?: number;
  size?: LockerSize;
  heightCm?: number;
  widthCm?: number;
  depthCm?: number;
  esp32UnitId?: string;
}

const NUMBER_FIELDS = ['rowPosition', 'columnPosition', 'heightCm', 'widthCm', 'depthCm'] as const;
type NumberField = (typeof NUMBER_FIELDS)[number];

const ORIGINAL_NUMBER: Record<NumberField, (locker: EditableLocker) => number | null> = {
  rowPosition: (locker) => locker.row_position,
  columnPosition: (locker) => locker.column_position,
  heightCm: (locker) => locker.height_cm,
  widthCm: (locker) => locker.width_cm,
  depthCm: (locker) => locker.depth_cm,
};

function isLockerSize(value: string): value is LockerSize {
  return (LOCKER_SIZES as readonly string[]).includes(value);
}

/** A whole number above zero, or null when the text is anything else. */
function parseWholeNumber(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function numberText(value: number | null): string {
  return value == null ? '' : String(value);
}

export function formFromLocker(locker: EditableLocker): LockerFormValues {
  return {
    lockerNumber: locker.locker_number,
    rowPosition: numberText(locker.row_position),
    columnPosition: numberText(locker.column_position),
    size: locker.size ?? '',
    heightCm: numberText(locker.height_cm),
    widthCm: numberText(locker.width_cm),
    depthCm: numberText(locker.depth_cm),
    esp32UnitId: locker.esp32_unit_id ?? '',
  };
}

export function validateLockerForm(values: LockerFormValues, original: EditableLocker): LockerFormErrors {
  const errors: LockerFormErrors = {};

  const lockerNumber = values.lockerNumber.trim();
  if (lockerNumber === '') errors.lockerNumber = 'Enter a locker number.';
  else if (lockerNumber.length > MAX_LOCKER_NUMBER_LENGTH) {
    errors.lockerNumber = `Use ${MAX_LOCKER_NUMBER_LENGTH} characters or fewer.`;
  }

  for (const field of NUMBER_FIELDS) {
    const text = values[field].trim();
    // A value the locker never had may stay blank; it is simply not sent.
    if (text === '' && ORIGINAL_NUMBER[field](original) === null) continue;
    if (parseWholeNumber(text) === null) errors[field] = 'Enter a whole number above 0.';
  }

  const size = values.size.trim();
  if (size === '') {
    if (original.size !== null && original.size !== '') errors.size = 'Choose a size.';
  } else if (!isLockerSize(size)) {
    errors.size = 'Choose a size.';
  }

  const hardwareId = values.esp32UnitId.trim();
  if (hardwareId.length > MAX_HARDWARE_ID_LENGTH) {
    errors.esp32UnitId = `Use ${MAX_HARDWARE_ID_LENGTH} characters or fewer.`;
  } else if (hardwareId === '' && (original.esp32_unit_id ?? '') !== '') {
    errors.esp32UnitId = 'A hardware ID can be changed here but not removed.';
  }

  return errors;
}

export function hasErrors(errors: LockerFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

/** The fields whose value differs from the locker. Call this only on a valid form. */
export function buildLockerPatch(values: LockerFormValues, original: EditableLocker): LockerPatch {
  const patch: LockerPatch = {};

  const lockerNumber = values.lockerNumber.trim();
  if (lockerNumber !== '' && lockerNumber !== original.locker_number) patch.lockerNumber = lockerNumber;

  for (const field of NUMBER_FIELDS) {
    const parsed = parseWholeNumber(values[field]);
    if (parsed !== null && parsed !== ORIGINAL_NUMBER[field](original)) patch[field] = parsed;
  }

  const size = values.size.trim();
  if (isLockerSize(size) && size !== original.size) patch.size = size;

  const hardwareId = values.esp32UnitId.trim();
  if (hardwareId !== '' && hardwareId !== (original.esp32_unit_id ?? '')) patch.esp32UnitId = hardwareId;

  return patch;
}

export function hasPatchChanges(patch: LockerPatch): boolean {
  return Object.keys(patch).length > 0;
}
