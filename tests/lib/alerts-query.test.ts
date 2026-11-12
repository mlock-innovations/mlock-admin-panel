import { describe, expect, it } from 'vitest';
import { buildAlertsQuery } from '../../features/alerts/lib/alerts-query';

describe('buildAlertsQuery', () => {
  it('leaves out empty filters and asks for the first page', () => {
    expect(buildAlertsQuery({ status: '', severity: '', category: '' }, 0, 10)).toBe('limit=10&offset=0');
  });

  it('includes every filter that is set, in a fixed order', () => {
    expect(buildAlertsQuery({ status: 'open', severity: 'critical', category: 'refund' }, 0, 10)).toBe(
      'status=open&severity=critical&category=refund&limit=10&offset=0',
    );
  });

  it('counts pages from 0: page 2 with 10 per page starts at 20', () => {
    expect(buildAlertsQuery({ status: '', severity: '', category: '' }, 2, 10)).toBe('limit=10&offset=20');
  });

  it('never asks for a negative offset', () => {
    expect(buildAlertsQuery({ status: '', severity: '', category: '' }, -3, 10)).toBe('limit=10&offset=0');
  });

  it('safely encodes unusual filter text', () => {
    expect(buildAlertsQuery({ status: 'a&b=c', severity: '', category: '' }, 0, 10)).toBe('status=a%26b%3Dc&limit=10&offset=0');
  });
});
