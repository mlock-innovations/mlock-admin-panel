// The statuses an admin can switch a station to: every status except the current one.
export function statusChangeOptions(all: readonly string[], current: string): string[] {
  return all.filter((status) => status !== current);
}

// Decommissioning takes a station out of service for good, so it asks first.
export function requiresConfirmation(status: string): boolean {
  return status === 'decommissioned';
}
