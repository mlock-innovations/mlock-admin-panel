import { describe, expect, it } from 'vitest';
import { buildStationOptions } from '../../features/notifications/lib/station-options';

function station(id: string, name: string, city = 'Indore') {
  return { id, name, city };
}

describe('buildStationOptions', () => {
  it('labels each station with its name and city, sorted by label', () => {
    const options = buildStationOptions([station('b1', 'Zeta'), station('a1', 'Alpha')]);
    expect(options.map((option) => option.label)).toEqual(['Alpha, Indore', 'Zeta, Indore']);
  });

  it('adds the first 8 characters of the id only when two stations would look the same', () => {
    const options = buildStationOptions([
      station('9d4e7a21-0000', 'Oversight Station A'),
      station('c0ffee00-0000', 'STIND-01'),
      station('3f2b8c1e-0000', 'Oversight Station A'),
    ]);
    expect(options.map((option) => option.label)).toEqual([
      'Oversight Station A, Indore (3f2b8c1e)',
      'Oversight Station A, Indore (9d4e7a21)',
      'STIND-01, Indore',
    ]);
  });

  it('does not treat the same name in different cities as a clash', () => {
    const options = buildStationOptions([station('a1', 'Central', 'Indore'), station('b1', 'Central', 'Bhopal')]);
    expect(options.map((option) => option.label)).toEqual(['Central, Bhopal', 'Central, Indore']);
  });

  it('adds the id to every station in a group of three', () => {
    const options = buildStationOptions([
      station('11111111-x', 'Dup'),
      station('22222222-x', 'Dup'),
      station('33333333-x', 'Dup'),
    ]);
    expect(options.map((option) => option.label)).toEqual([
      'Dup, Indore (11111111)',
      'Dup, Indore (22222222)',
      'Dup, Indore (33333333)',
    ]);
  });

  it('keeps the order stable whatever order the stations arrive in', () => {
    const forwards = buildStationOptions([station('11111111-x', 'Dup'), station('22222222-x', 'Dup')]);
    const backwards = buildStationOptions([station('22222222-x', 'Dup'), station('11111111-x', 'Dup')]);
    expect(backwards).toEqual(forwards);
  });

  it('uses just the name when the city is blank, and trims stray spaces', () => {
    const options = buildStationOptions([station('s1', '  Solo  ', '   ')]);
    expect(options).toEqual([{ id: 's1', name: 'Solo', city: '', label: 'Solo' }]);
  });

  it('keeps the id, name and city on each option', () => {
    expect(buildStationOptions([station('s1', 'STIND-01')])).toEqual([
      { id: 's1', name: 'STIND-01', city: 'Indore', label: 'STIND-01, Indore' },
    ]);
  });

  it('returns an empty list when there are no stations', () => {
    expect(buildStationOptions([])).toEqual([]);
  });
});
