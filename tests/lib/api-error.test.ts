import { describe, expect, it } from 'vitest';
import { extractApiError } from '../../features/notifications/lib/api-error';

const FALLBACK = 'Something went wrong.';

describe('extractApiError', () => {
  it('reads the backend error format: error.message and error.code', () => {
    const body = { success: false, error: { code: 'TEMPLATE_NAME_EXISTS', message: "A template named 'x' already exists" } };
    expect(extractApiError(body, FALLBACK)).toEqual({
      message: "A template named 'x' already exists",
      code: 'TEMPLATE_NAME_EXISTS',
    });
  });

  it('reads the format our own proxies send: error as text, code at the top', () => {
    const body = { error: 'Template not found', code: 'TEMPLATE_NOT_FOUND' };
    expect(extractApiError(body, FALLBACK)).toEqual({ message: 'Template not found', code: 'TEMPLATE_NOT_FOUND' });
  });

  it('reads a plain top-level message, as the old proxies assumed', () => {
    expect(extractApiError({ message: 'Old style' }, FALLBACK)).toEqual({ message: 'Old style', code: null });
  });

  it('uses the fallback when there is nothing usable', () => {
    for (const body of [null, undefined, 42, 'text', [], {}, { error: {} }, { error: 7 }]) {
      expect(extractApiError(body, FALLBACK)).toEqual({ message: FALLBACK, code: null });
    }
  });

  it('treats an empty or blank message as missing', () => {
    expect(extractApiError({ error: { message: '   ', code: 'X' } }, FALLBACK)).toEqual({ message: FALLBACK, code: 'X' });
    expect(extractApiError({ error: '' }, FALLBACK).message).toBe(FALLBACK);
  });

  it('ignores a code that is not text', () => {
    expect(extractApiError({ error: { message: 'Bad', code: 500 } }, FALLBACK)).toEqual({ message: 'Bad', code: null });
  });

  it('trims the message', () => {
    expect(extractApiError({ error: { message: '  Padded  ' } }, FALLBACK).message).toBe('Padded');
  });
});
