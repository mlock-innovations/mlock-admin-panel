import { describe, expect, it } from 'vitest';
import {
  ADMIN_SETTABLE_STATUSES,
  LOCKER_STATUSES,
  buildLockerStatusChips,
  capitalise,
  dimensionsLabel,
  doorLabel,
  doorTone,
  lockerStatusTone,
  positionLabel,
  sizeLabel,
} from '../../features/lockers/lib/locker-display';

describe('lockerStatusTone', () => {
  it('gives each status its colour and falls back to neutral', () => {
    expect(LOCKER_STATUSES.map((status) => lockerStatusTone(status))).toEqual(['success', 'info', 'neutral', 'warning', 'danger']);
    expect(lockerStatusTone('something-new')).toBe('neutral');
  });
});

describe('doorTone', () => {
  it('is green when closed, red when open and grey when unknown or missing', () => {
    expect(doorTone('closed')).toBe('success');
    expect(doorTone('open')).toBe('danger');
    expect(doorTone('unknown')).toBe('neutral');
    expect(doorTone(null)).toBe('neutral');
  });
});

describe('labels', () => {
  it('capitalises words and shows a dash when there is nothing to show', () => {
    expect(capitalise('maintenance')).toBe('Maintenance');
    expect(capitalise('')).toBe('');
    expect(doorLabel('closed')).toBe('Closed');
    expect(doorLabel(null)).toBe('\u2014');
    expect(sizeLabel('phone')).toBe('Phone');
    expect(sizeLabel(null)).toBe('\u2014');
  });
});

describe('dimensionsLabel', () => {
  it('writes width x height x depth and shows a dash when any value is missing or zero', () => {
    expect(dimensionsLabel(30, 40, 50)).toBe('30\u00d740\u00d750 cm');
    expect(dimensionsLabel(null, 40, 50)).toBe('\u2014');
    expect(dimensionsLabel(30, 0, 50)).toBe('\u2014');
  });
});

describe('positionLabel', () => {
  it('writes the row and column, or a dash when either is missing', () => {
    expect(positionLabel(2, 3)).toBe('Row 2, Col 3');
    expect(positionLabel(null, 3)).toBe('\u2014');
    expect(positionLabel(2, null)).toBe('\u2014');
  });
});

describe('buildLockerStatusChips', () => {
  it('starts with All and lists every status in order with its count', () => {
    const chips = buildLockerStatusChips([{ status: 'available' }, { status: 'available' }, { status: 'occupied' }]);
    expect(chips.map((chip) => chip.value)).toEqual(['', 'available', 'occupied', 'reserved', 'maintenance', 'offline']);
    expect(chips.map((chip) => chip.count)).toEqual([3, 2, 1, 0, 0, 0]);
    expect(chips[0]?.label).toBe('All');
    expect(chips[0]?.tone).toBeUndefined();
    expect(chips[1]?.tone).toBe('success');
    expect(chips[5]?.tone).toBe('danger');
  });
});

describe('ADMIN_SETTABLE_STATUSES', () => {
  it('leaves out the system-managed statuses', () => {
    expect([...ADMIN_SETTABLE_STATUSES]).toEqual(['available', 'maintenance', 'offline']);
  });
});
