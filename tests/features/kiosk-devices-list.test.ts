import { describe, expect, it } from 'vitest';
import { deviceStatusLabel, orderedDevices } from '@/features/kiosk/lib/kiosk-devices-list';

// How the "Station screens" card orders its rows and names their status.

type Row = { id: string; name: string; status: 'active' | 'revoked' };

const row = (id: string, name: string, status: Row['status']): Row => ({ id, name, status });

describe('orderedDevices', () => {
  it('lists active screens before revoked ones', () => {
    const result = orderedDevices([row('1', 'Old gate', 'revoked'), row('2', 'Main hall', 'active')]);
    expect(result.map((device) => device.id)).toEqual(['2', '1']);
  });

  it('sorts by name inside each group, ignoring upper and lower case', () => {
    const result = orderedDevices([
      row('1', 'zebra', 'active'),
      row('2', 'Apple', 'active'),
      row('3', 'mango', 'active'),
      row('4', 'beta', 'revoked'),
      row('5', 'Alpha', 'revoked'),
    ]);
    expect(result.map((device) => device.id)).toEqual(['2', '3', '1', '5', '4']);
  });

  it('keeps the original order for screens with the same name', () => {
    const result = orderedDevices([row('1', 'Gate', 'active'), row('2', 'Gate', 'active'), row('3', 'Gate', 'active')]);
    expect(result.map((device) => device.id)).toEqual(['1', '2', '3']);
  });

  it('does not change the list it was given', () => {
    const input = [row('1', 'B', 'revoked'), row('2', 'A', 'active')];
    const copy = [...input];
    orderedDevices(input);
    expect(input).toEqual(copy);
  });

  it('returns an empty list for an empty list', () => {
    expect(orderedDevices([])).toEqual([]);
  });
});

describe('deviceStatusLabel', () => {
  it('names each status in plain words', () => {
    expect(deviceStatusLabel('active')).toBe('Active');
    expect(deviceStatusLabel('revoked')).toBe('Revoked');
  });
});
