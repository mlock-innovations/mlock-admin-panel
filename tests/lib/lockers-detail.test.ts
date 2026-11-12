import { describe, expect, it } from 'vitest';
import {
  alertSeverityTone,
  alertStatusTone,
  commandStatusTone,
  humanise,
  openAlertCount,
} from '@/features/lockers/lib/locker-detail';

describe('humanise', () => {
  it('turns snake_case into a sentence', () => {
    expect(humanise('unlock_authorized')).toBe('Unlock authorized');
    expect(humanise('timed_out')).toBe('Timed out');
  });

  it('capitalises a single word and keeps an empty text empty', () => {
    expect(humanise('executed')).toBe('Executed');
    expect(humanise('')).toBe('');
  });
});

describe('commandStatusTone', () => {
  it('gives every status the database allows its own tone', () => {
    const expected: Record<string, string> = {
      pending: 'neutral',
      published: 'neutral',
      sent: 'neutral',
      acknowledged: 'info',
      executed: 'success',
      failed: 'danger',
      timed_out: 'danger',
      expired: 'warning',
    };
    for (const [status, tone] of Object.entries(expected)) {
      expect(commandStatusTone(status), status).toBe(tone);
    }
  });

  it('shows an unknown status as grey', () => {
    expect(commandStatusTone('something_new')).toBe('neutral');
  });
});

describe('alertSeverityTone', () => {
  it('maps critical, high, medium and low', () => {
    expect(alertSeverityTone('critical')).toBe('danger');
    expect(alertSeverityTone('high')).toBe('warning');
    expect(alertSeverityTone('medium')).toBe('info');
    expect(alertSeverityTone('low')).toBe('neutral');
  });

  it('shows an unknown severity as grey', () => {
    expect(alertSeverityTone('urgent')).toBe('neutral');
  });
});

describe('alertStatusTone', () => {
  it('maps every status the database allows', () => {
    const expected: Record<string, string> = {
      open: 'warning',
      acknowledged: 'info',
      investigating: 'info',
      resolved: 'success',
      auto_resolved: 'success',
    };
    for (const [status, tone] of Object.entries(expected)) {
      expect(alertStatusTone(status), status).toBe(tone);
    }
  });

  it('shows an unknown status as grey', () => {
    expect(alertStatusTone('closed')).toBe('neutral');
  });
});

describe('openAlertCount', () => {
  it('counts alerts that are not resolved', () => {
    const alerts = [{ status: 'open' }, { status: 'acknowledged' }, { status: 'investigating' }, { status: 'resolved' }, { status: 'auto_resolved' }];
    expect(openAlertCount(alerts)).toBe(3);
  });

  it('is zero when there are no alerts', () => {
    expect(openAlertCount([])).toBe(0);
  });
});
