import { describe, expect, it } from 'vitest';
import { backendErrorMessage } from '../../lib/backend-error-message';

describe('backendErrorMessage', () => {
  it('reads the nested message the backend sends', () => {
    expect(backendErrorMessage({ success: false, error: { code: 'ALERT_NOT_FOUND', message: 'Alert not found' } }, 'Failed')).toBe('Alert not found');
  });

  it('reads an error that is already plain text', () => {
    expect(backendErrorMessage({ error: 'Something broke' }, 'Failed')).toBe('Something broke');
  });

  it('reads a top-level message', () => {
    expect(backendErrorMessage({ message: 'Rate limited' }, 'Failed')).toBe('Rate limited');
  });

  it('uses the fallback when nothing readable is there', () => {
    expect(backendErrorMessage({}, 'Failed to load alerts')).toBe('Failed to load alerts');
    expect(backendErrorMessage(null, 'Failed to load alerts')).toBe('Failed to load alerts');
    expect(backendErrorMessage('oops', 'Failed to load alerts')).toBe('Failed to load alerts');
    expect(backendErrorMessage({ error: { message: '   ' } }, 'Failed to load alerts')).toBe('Failed to load alerts');
    expect(backendErrorMessage({ error: 42 }, 'Failed to load alerts')).toBe('Failed to load alerts');
  });
});
