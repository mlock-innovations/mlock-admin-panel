import { describe, expect, it } from 'vitest';
import { classifyWalletQuery, isUuid } from '../../features/wallet/lib/wallet-search';

const USER_ID = '28f08af4-7674-4c8a-a653-b458f3c13246';

describe('isUuid', () => {
  it('accepts a user id in either letter case', () => {
    expect(isUuid(USER_ID)).toBe(true);
    expect(isUuid(USER_ID.toUpperCase())).toBe(true);
  });

  it('rejects anything else', () => {
    expect(isUuid('28f08af4-7674')).toBe(false);
    expect(isUuid(`${USER_ID}0`)).toBe(false);
    expect(isUuid('zzzzzzzz-7674-4c8a-a653-b458f3c13246')).toBe(false);
    expect(isUuid('')).toBe(false);
  });
});

describe('classifyWalletQuery', () => {
  it('is idle while nothing is typed', () => {
    expect(classifyWalletQuery('')).toEqual({ kind: 'idle' });
    expect(classifyWalletQuery('   ')).toEqual({ kind: 'idle' });
  });

  it('asks for more when only one character is typed', () => {
    expect(classifyWalletQuery('a')).toEqual({ kind: 'short' });
    expect(classifyWalletQuery('  a  ')).toEqual({ kind: 'short' });
  });

  it('goes straight to the wallet when a user id is pasted', () => {
    expect(classifyWalletQuery(USER_ID)).toEqual({ kind: 'userId', userId: USER_ID });
    expect(classifyWalletQuery(`  ${USER_ID}  `)).toEqual({ kind: 'userId', userId: USER_ID });
  });

  it('searches by name, trimmed', () => {
    expect(classifyWalletQuery('  Saif  ')).toEqual({ kind: 'search', term: 'Saif' });
  });

  it('searches by the text as typed when it is not a phone number', () => {
    expect(classifyWalletQuery('Room 5')).toEqual({ kind: 'search', term: 'Room 5' });
    expect(classifyWalletQuery('28f08af4-7674')).toEqual({ kind: 'search', term: '28f08af4-7674' });
  });

  it('cleans a phone number down to digits and a leading plus', () => {
    expect(classifyWalletQuery('+91 99999 99999')).toEqual({ kind: 'search', term: '+919999999999' });
    expect(classifyWalletQuery('(99999) 99999')).toEqual({ kind: 'search', term: '9999999999' });
    expect(classifyWalletQuery('99999-99999')).toEqual({ kind: 'search', term: '9999999999' });
  });

  it('still waits for two characters of a phone number', () => {
    expect(classifyWalletQuery('9')).toEqual({ kind: 'short' });
    expect(classifyWalletQuery('99')).toEqual({ kind: 'search', term: '99' });
  });
});
