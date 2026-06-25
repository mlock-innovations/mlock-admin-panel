'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchRoles, fetchAdminUsers, assignRole } from '../api/roles.api';
import type { Role, AdminUser } from '../types/role.types';

export function useRoles() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignError, setAssignError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [rolesData, usersData] = await Promise.all([fetchRoles(), fetchAdminUsers()]);
      setRoles(rolesData);
      setAdminUsers(usersData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load roles data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const assign = useCallback(async (userId: string, roleId: string): Promise<boolean> => {
    if (!roleId) { setAssignError('Select a role first.'); return false; }
    setAssignLoading(true);
    setAssignError('');
    try {
      await assignRole(userId, roleId);
      await load();
      setAssignLoading(false);
      return true;
    } catch (err) {
      setAssignError(err instanceof Error ? err.message : 'Failed to assign role');
      setAssignLoading(false);
      return false;
    }
  }, [load]);

  return { roles, adminUsers, loading, error, assignLoading, assignError, assign, clearAssignError: () => setAssignError(''), refresh: load };
}
