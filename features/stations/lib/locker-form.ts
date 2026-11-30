import type { LockerSize } from './locker-sizes';

// Everything is a string while the person types. It becomes numbers only when the locker is created.
export interface LockerFormValues {
  lockerNumber: string;
  rowPosition: string;
  columnPosition: string;
  size: LockerSize;
  heightCm: string;
  widthCm: string;
  depthCm: string;
}

export const EMPTY_LOCKER_FORM: LockerFormValues = {
  lockerNumber: '',
  rowPosition: '',
  columnPosition: '',
  size: 'small',
  heightCm: '',
  widthCm: '',
  depthCm: '',
};

function positiveNumber(value: string): number | null {
  if (value.trim() === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

// Returns a plain-language problem, or null when the form is ready to send.
export function validateLockerForm(values: LockerFormValues): string | null {
  if (values.lockerNumber.trim() === '') return 'Enter a locker number.';
  const row = positiveNumber(values.rowPosition);
  const column = positiveNumber(values.columnPosition);
  if (row === null || column === null || !Number.isInteger(row) || !Number.isInteger(column)) {
    return 'Row and column must be whole numbers, 1 or more.';
  }
  const sizes = [values.heightCm, values.widthCm, values.depthCm];
  if (sizes.some((size) => positiveNumber(size) === null)) return 'Height, width and depth must be numbers above 0.';
  return null;
}
