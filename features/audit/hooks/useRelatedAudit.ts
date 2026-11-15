'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchRelatedAudit } from '../api/audit.api';
import type { AuditEntry } from '../types/audit.types';

export const RELATED_RECORD_LIMIT = 10;
export const RELATED_ADMIN_LIMIT = 5;

// The other actions around one audit entry: on the same record, and by the same admin. The entry itself is left out.
export function useRelatedAudit(entry: AuditEntry) {
  const [sameRecord, setSameRecord] = useState<AuditEntry[]>([]);
  const [sameAdmin, setSameAdmin] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { id, entity_id: entityId, admin_id: adminId } = entry;

  const load = useCallback(async () => {
    try {
      const [record, admin] = await Promise.all([
        entityId ? fetchRelatedAudit({ entityId }, RELATED_RECORD_LIMIT + 1) : Promise.resolve<AuditEntry[]>([]),
        fetchRelatedAudit({ adminId }, RELATED_ADMIN_LIMIT + 1),
      ]);
      setSameRecord(record.filter((item) => item.id !== id).slice(0, RELATED_RECORD_LIMIT));
      setSameAdmin(admin.filter((item) => item.id !== id).slice(0, RELATED_ADMIN_LIMIT));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load related actions');
    } finally {
      setLoading(false);
    }
  }, [id, entityId, adminId]);

  useEffect(() => {
    void load();
  }, [load]);

  return { sameRecord, sameAdmin, loading, error };
}
