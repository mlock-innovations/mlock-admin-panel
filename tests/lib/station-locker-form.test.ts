import { describe, expect, it } from 'vitest';
import { EMPTY_LOCKER_FORM, validateLockerForm, type LockerFormValues } from '../../features/stations/lib/locker-form';
import { LOCKER_SIZE_OPTIONS } from '../../features/stations/lib/locker-sizes';

const valid: LockerFormValues = {
  lockerNumber: 'L04',
  rowPosition: '2',
  columnPosition: '3',
  size: 'medium',
  heightCm: '30',
  widthCm: '40',
  depthCm: '50',
};

function form(overrides: Partial<LockerFormValues> = {}): LockerFormValues {
  return { ...valid, ...overrides };
}

const ROW_COLUMN_MESSAGE = 'Row and column must be whole numbers, 1 or more.';
const DIMENSION_MESSAGE = 'Height, width and depth must be numbers above 0.';

describe('EMPTY_LOCKER_FORM', () => {
  it('starts blank with the small size chosen, and is not yet valid', () => {
    expect(EMPTY_LOCKER_FORM.size).toBe('small');
    expect(EMPTY_LOCKER_FORM.lockerNumber).toBe('');
    expect(validateLockerForm(EMPTY_LOCKER_FORM)).toBe('Enter a locker number.');
  });
});

describe('validateLockerForm', () => {
  it('accepts a complete form', () => {
    expect(validateLockerForm(valid)).toBeNull();
  });

  it('asks for a locker number first, even when other fields are also wrong', () => {
    expect(validateLockerForm(form({ lockerNumber: '   ', rowPosition: 'x' }))).toBe('Enter a locker number.');
  });

  it('needs row and column to be whole numbers of 1 or more', () => {
    for (const bad of ['', '0', '-1', '2.5', 'abc']) {
      expect(validateLockerForm(form({ rowPosition: bad }))).toBe(ROW_COLUMN_MESSAGE);
      expect(validateLockerForm(form({ columnPosition: bad }))).toBe(ROW_COLUMN_MESSAGE);
    }
  });

  it('needs height, width and depth to be numbers above 0', () => {
    for (const bad of ['', '0', '-5', 'abc']) {
      expect(validateLockerForm(form({ heightCm: bad }))).toBe(DIMENSION_MESSAGE);
      expect(validateLockerForm(form({ widthCm: bad }))).toBe(DIMENSION_MESSAGE);
      expect(validateLockerForm(form({ depthCm: bad }))).toBe(DIMENSION_MESSAGE);
    }
  });

  it('allows decimal measurements but not decimal positions', () => {
    expect(validateLockerForm(form({ heightCm: '30.5', widthCm: '40.25', depthCm: '0.5' }))).toBeNull();
    expect(validateLockerForm(form({ rowPosition: '1.5' }))).toBe(ROW_COLUMN_MESSAGE);
  });
});

describe('LOCKER_SIZE_OPTIONS', () => {
  it('offers the four sizes in order, with Phone Locker spelled out', () => {
    expect(LOCKER_SIZE_OPTIONS.map((option) => option.value)).toEqual(['small', 'medium', 'large', 'phone']);
    expect(LOCKER_SIZE_OPTIONS.find((option) => option.value === 'phone')?.label).toBe('Phone Locker');
  });
});
