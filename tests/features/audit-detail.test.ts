import { describe, expect, it } from 'vitest';
import { buildDetailRows } from '../../features/audit/lib/audit-detail';
import { formatDate } from '../../utils/formatters';
import type { AuditEntry } from '../../features/audit/types/audit.types';

const MAC_CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

function entry(overrides: Partial<AuditEntry> = {}): AuditEntry {
  return {
    id: 'a1',
    admin_id: 'admin-1',
    action: 'ADMIN_LOGIN_SUCCEEDED',
    entity_type: 'admin_user',
    entity_id: 'e1',
    before_data: null,
    after_data: null,
    ip_address: '::1',
    created_at: '2026-10-13T04:18:00.000Z',
    admin_name: 'Bootstrap Admin',
    ...overrides,
  };
}

function rowsOf(e: AuditEntry): Record<string, string> {
  return Object.fromEntries(buildDetailRows(e));
}

describe('buildDetailRows', () => {
  it('shows the browser in plain words and the raw browser string', () => {
    const rows = rowsOf(entry({ user_agent: MAC_CHROME }));
    expect(rows['Browser']).toBe('Chrome on macOS');
    expect(rows['User agent']).toBe(MAC_CHROME);
  });

  it('shows "Unknown browser" and a dash for older entries with no browser recorded', () => {
    expect(rowsOf(entry({ user_agent: null }))['Browser']).toBe('Unknown browser');
    expect(rowsOf(entry({ user_agent: null }))['User agent']).toBe('—');
    expect(rowsOf(entry())['Browser']).toBe('Unknown browser');
  });

  it('keeps the existing rows in order, with browser after the IP address', () => {
    expect(buildDetailRows(entry({ user_agent: MAC_CHROME })).map(([label]) => label)).toEqual([
      'Admin',
      'Time',
      'Entity Type',
      'Entity ID',
      'IP Address',
      'Browser',
      'User agent',
    ]);
  });

  it('formats the time and falls back to the admin id when the name is missing', () => {
    const rows = rowsOf(entry({ admin_name: undefined }));
    expect(rows['Admin']).toBe('admin-1');
    expect(rows['Time']).toBe(formatDate('2026-10-13T04:18:00.000Z'));
  });

  it('shows dashes for missing entity and address', () => {
    const rows = rowsOf(entry({ entity_type: null, entity_id: null, ip_address: null }));
    expect(rows['Entity Type']).toBe('—');
    expect(rows['Entity ID']).toBe('—');
    expect(rows['IP Address']).toBe('—');
  });
});
