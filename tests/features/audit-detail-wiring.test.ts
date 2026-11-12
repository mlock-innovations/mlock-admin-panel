import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('the audit entry side panel uses the shared row builder', () => {
  const source = readFileSync('features/audit/components/AuditDetailPanel.tsx', 'utf-8');

  it('builds its rows with buildDetailRows', () => {
    expect(source).toContain('buildDetailRows(entry)');
    expect(source).toContain("from '../lib/audit-detail'");
  });

  it('no longer builds its own list of rows', () => {
    expect(source).not.toContain("['IP Address'");
  });
});
