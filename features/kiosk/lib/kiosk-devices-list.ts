export type DeviceStatus = 'active' | 'revoked';

// The least the list needs to know about a screen. The full device type fits this shape.
interface OrderableDevice {
  name: string;
  status: DeviceStatus;
}

const STATUS_LABELS: Record<DeviceStatus, string> = {
  active: 'Active',
  revoked: 'Revoked',
};

const byName = (a: OrderableDevice, b: OrderableDevice): number =>
  a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

/** Active screens first, then revoked ones. Each group is sorted by name. Returns a new list. */
export function orderedDevices<T extends OrderableDevice>(devices: readonly T[]): T[] {
  const active = devices.filter((device) => device.status === 'active').sort(byName);
  const revoked = devices.filter((device) => device.status !== 'active').sort(byName);
  return [...active, ...revoked];
}

export function deviceStatusLabel(status: DeviceStatus): string {
  return STATUS_LABELS[status];
}
