import { describe, expect, it } from 'vitest';
import {
  MAX_HARDWARE_ID_LENGTH,
  MAX_LOCKER_NUMBER_LENGTH,
  buildLockerPatch,
  formFromLocker,
  hasErrors,
  hasPatchChanges,
  sizeOptionLabel,
  validateLockerForm,
  type EditableLocker,
  type LockerFormValues,
} from '../../features/lockers/lib/locker-form';

const base: EditableLocker = {
  locker_number: 'L04',
  row_position: 2,
  column_position: 3,
  size: 'medium',
  height_cm: 30,
  width_cm: 40,
  depth_cm: 50,
  esp32_unit_id: 'ESP-1',
};

function form(overrides: Partial<LockerFormValues> = {}): LockerFormValues {
  return { ...formFromLocker(base), ...overrides };
}

describe('formFromLocker', () => {
  it('turns numbers into text and missing values into blanks', () => {
    expect(formFromLocker(base)).toEqual({
      lockerNumber: 'L04',
      rowPosition: '2',
      columnPosition: '3',
      size: 'medium',
      heightCm: '30',
      widthCm: '40',
      depthCm: '50',
      esp32UnitId: 'ESP-1',
    });
    const bare: EditableLocker = { ...base, row_position: null, size: null, esp32_unit_id: null };
    expect(formFromLocker(bare).rowPosition).toBe('');
    expect(formFromLocker(bare).size).toBe('');
    expect(formFromLocker(bare).esp32UnitId).toBe('');
  });
});

describe('an untouched form', () => {
  it('has no errors and nothing to save', () => {
    expect(hasErrors(validateLockerForm(form(), base))).toBe(false);
    expect(hasPatchChanges(buildLockerPatch(form(), base))).toBe(false);
  });
});

describe('buildLockerPatch', () => {
  it('contains only the fields that changed, trimmed and as numbers', () => {
    const patch = buildLockerPatch(form({ lockerNumber: '  L05 ', rowPosition: '4', size: 'large', esp32UnitId: 'ESP-2' }), base);
    expect(patch).toEqual({ lockerNumber: 'L05', rowPosition: 4, size: 'large', esp32UnitId: 'ESP-2' });
  });

  it('fills in a value the locker never had', () => {
    const bare: EditableLocker = { ...base, row_position: null };
    expect(buildLockerPatch({ ...formFromLocker(bare), rowPosition: '2' }, bare)).toEqual({ rowPosition: 2 });
  });
});

describe('validateLockerForm: locker number', () => {
  it('is required and limited to the backend length', () => {
    expect(validateLockerForm(form({ lockerNumber: '   ' }), base).lockerNumber).toBe('Enter a locker number.');
    const tooLong = 'x'.repeat(MAX_LOCKER_NUMBER_LENGTH + 1);
    expect(validateLockerForm(form({ lockerNumber: tooLong }), base).lockerNumber).toBe(`Use ${MAX_LOCKER_NUMBER_LENGTH} characters or fewer.`);
    expect(validateLockerForm(form({ lockerNumber: 'x'.repeat(MAX_LOCKER_NUMBER_LENGTH) }), base).lockerNumber).toBeUndefined();
  });
});

describe('validateLockerForm: whole numbers', () => {
  it('rejects zero, negatives, decimals, words and blanks when the locker already had a value', () => {
    for (const bad of ['0', '-1', '2.5', 'abc', '']) {
      expect(validateLockerForm(form({ rowPosition: bad }), base).rowPosition).toBe('Enter a whole number above 0.');
    }
    expect(validateLockerForm(form({ depthCm: '12' }), base).depthCm).toBeUndefined();
  });

  it('lets a value the locker never had stay blank, and does not send it', () => {
    const bare: EditableLocker = { ...base, row_position: null };
    const values = formFromLocker(bare);
    expect(validateLockerForm(values, bare).rowPosition).toBeUndefined();
    expect('rowPosition' in buildLockerPatch(values, bare)).toBe(false);
  });
});

describe('validateLockerForm: size', () => {
  it('needs one of the four sizes, unless the locker never had one', () => {
    expect(validateLockerForm(form({ size: '' }), base).size).toBe('Choose a size.');
    expect(validateLockerForm(form({ size: 'huge' }), base).size).toBe('Choose a size.');
    expect(validateLockerForm(form({ size: 'phone' }), base).size).toBeUndefined();
    const bare: EditableLocker = { ...base, size: null };
    expect(validateLockerForm({ ...formFromLocker(bare), size: '' }, bare).size).toBeUndefined();
    expect(sizeOptionLabel('phone')).toBe('Phone locker');
    expect(sizeOptionLabel('small')).toBe('Small');
  });
});

describe('validateLockerForm: hardware ID', () => {
  it('has a length limit, cannot be removed once set, and may stay blank when never set', () => {
    const tooLong = 'x'.repeat(MAX_HARDWARE_ID_LENGTH + 1);
    expect(validateLockerForm(form({ esp32UnitId: tooLong }), base).esp32UnitId).toBe(`Use ${MAX_HARDWARE_ID_LENGTH} characters or fewer.`);
    expect(validateLockerForm(form({ esp32UnitId: '  ' }), base).esp32UnitId).toBe('A hardware ID can be changed here but not removed.');
    const unpaired: EditableLocker = { ...base, esp32_unit_id: null };
    const values = formFromLocker(unpaired);
    expect(validateLockerForm(values, unpaired).esp32UnitId).toBeUndefined();
    expect('esp32UnitId' in buildLockerPatch(values, unpaired)).toBe(false);
  });
});
