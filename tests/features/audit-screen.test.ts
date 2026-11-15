import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string): string => readFileSync(path, 'utf-8');

describe('Audit Log screen', () => {
  const view = read('features/audit/components/AuditView.tsx');
  const bar = read('features/audit/components/AuditFilterBar.tsx');
  const panel = read('features/audit/components/AuditDetailPanel.tsx');

  it('uses the shared page, card, table and pager', () => {
    for (const part of ['PageContainer', 'TableCard', 'DataTable', 'Pagination', 'EmptyState', 'Skeleton']) expect(view).toContain(part);
  });

  it('opens an entry from the address bar like the other pages, and has no inline styles', () => {
    expect(view).toContain('useUrlSelection');
    expect(view).not.toContain('style={{');
  });

  it('lets you step to the newer and older entry without leaving the panel', () => {
    expect(view).toContain('newer');
    expect(view).toContain('older');
    expect(panel).toContain('Newer');
    expect(panel).toContain('Older');
  });

  it('shows the readable summary in the table, never raw JSON', () => {
    const columns = read('features/audit/components/audit-columns.tsx');
    expect(columns).toContain('summarizeEntry');
    expect(columns).toContain('actionLabel');
    expect(columns).not.toContain('JSON.stringify');
  });

  it('filters with a search box and chips instead of a dropdown', () => {
    for (const part of ['SearchInput', 'FilterChips', 'AUDIT_GROUP_OPTIONS', 'AUDIT_RANGE_OPTIONS']) expect(bar).toContain(part);
    expect(bar).not.toContain('SelectTrigger');
  });

  it('builds the request from the tested query builder', () => {
    const api = read('features/audit/api/audit.api.ts');
    expect(api).toContain('buildAuditQuery');
    expect(api).toContain('buildRelatedQuery');
  });

  it('shows a wide slide-over with the changes, the record link and the related actions', () => {
    for (const part of ['SlideOver', 'size="wide"', 'bare', 'buildChanges(', 'CopyableValue', 'entityHref(', 'AuditRelated', 'describeEntry(']) expect(panel).toContain(part);
    expect(panel).not.toContain("position: 'fixed'");
  });

  it('loads the related actions with its own hook', () => {
    expect(read('features/audit/hooks/useRelatedAudit.ts')).toContain('fetchRelatedAudit');
  });
});
