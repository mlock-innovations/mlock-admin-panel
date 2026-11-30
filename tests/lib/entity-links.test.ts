import { describe, it, expect } from 'vitest';
import {
  OPEN_QUERY_PARAM,
  STATION_QUERY_PARAM,
  lockerDetailHref,
  readOpenId,
  stationDetailHref,
  userDetailHref,
  paymentDetailHref,
  walletHref,
} from '@/utils/entity-links';

describe('userDetailHref', () => {
  it('points at the Users page with the id in the open parameter', () => {
    expect(userDetailHref('b049551b-0b5f-441f-acf5-dcfd8f6d348d')).toBe(
      '/users?open=b049551b-0b5f-441f-acf5-dcfd8f6d348d',
    );
  });

  it('encodes characters that would break the URL', () => {
    expect(userDetailHref('a&b=c d')).toBe('/users?open=a%26b%3Dc%20d');
  });
});

describe('lockerDetailHref', () => {
  it('carries both the station and the locker', () => {
    expect(lockerDetailHref('station-1', 'locker-9')).toBe('/lockers?station=station-1&open=locker-9');
  });

  it('encodes both ids', () => {
    expect(lockerDetailHref('a b', 'c&d')).toBe('/lockers?station=a%20b&open=c%26d');
  });
});

describe('stationDetailHref', () => {
  it('points at the Stations page with the id in the open parameter', () => {
    expect(stationDetailHref('station-1')).toBe('/stations?open=station-1');
  });

  it('encodes the id', () => {
    expect(stationDetailHref('a b&c')).toBe('/stations?open=a%20b%26c');
  });
});

describe('walletHref', () => {
  it('points at the Wallet page with the id in the open parameter', () => {
    expect(walletHref('u-1')).toBe('/wallet?open=u-1');
  });
});

describe('paymentDetailHref', () => {
  it('points at the Payments page with the id in the open parameter', () => {
    expect(paymentDetailHref('pay-1')).toBe('/payments?open=pay-1');
  });

  it('encodes the id', () => {
    expect(paymentDetailHref('a b&c')).toBe('/payments?open=a%20b%26c');
  });
});

describe('readOpenId', () => {
  it('returns the id when present', () => {
    expect(readOpenId('abc-123')).toBe('abc-123');
  });

  it('trims surrounding spaces', () => {
    expect(readOpenId('  abc-123  ')).toBe('abc-123');
  });

  it('returns null when the parameter is missing', () => {
    expect(readOpenId(null)).toBeNull();
  });

  it('returns null when the parameter is blank', () => {
    expect(readOpenId('')).toBeNull();
    expect(readOpenId('   ')).toBeNull();
  });
});

describe('query parameter names', () => {
  it('match the names used in generated links', () => {
    expect(userDetailHref('x')).toContain(`?${OPEN_QUERY_PARAM}=`);
    expect(lockerDetailHref('s', 'l')).toContain(`?${STATION_QUERY_PARAM}=`);
    expect(lockerDetailHref('s', 'l')).toContain(`&${OPEN_QUERY_PARAM}=`);
  });
});
