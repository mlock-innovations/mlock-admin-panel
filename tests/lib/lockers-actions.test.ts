import { describe, expect, it } from 'vitest';
import { lockerActionRules } from '@/features/lockers/lib/locker-detail';

describe('lockerActionRules', () => {
  it('blocks status changes and delete while a customer has the locker, whatever its status', () => {
    for (const status of ['available', 'occupied', 'reserved', 'maintenance', 'offline']) {
      const rules = lockerActionRules(status, true);
      expect(rules.canChangeStatus, status).toBe(false);
      expect(rules.canDelete, status).toBe(false);
      expect(rules.statusNote, status).toContain('customer');
      expect(rules.deleteNote, status).toContain('customer');
    }
  });

  it('lets a reserved locker change status with a warning, but not be deleted', () => {
    const rules = lockerActionRules('reserved', false);
    expect(rules.canChangeStatus).toBe(true);
    expect(rules.canDelete).toBe(false);
    expect(rules.statusNote).toContain('stuck');
    expect(rules.deleteNote).not.toBeNull();
  });

  it('lets an occupied locker with no booking be freed, but not deleted', () => {
    const rules = lockerActionRules('occupied', false);
    expect(rules.canChangeStatus).toBe(true);
    expect(rules.canDelete).toBe(false);
    expect(rules.statusNote).toContain('Available');
    expect(rules.deleteNote).not.toBeNull();
  });

  it('allows everything, with no notes, for available, maintenance and offline lockers', () => {
    for (const status of ['available', 'maintenance', 'offline']) {
      expect(lockerActionRules(status, false), status).toEqual({ canChangeStatus: true, canDelete: true, statusNote: null, deleteNote: null });
    }
  });
});
