import { describe, it, expect } from 'vitest';
import { initialsOf } from '../../components/layout/initials';

describe('initialsOf', () => {
  it('uses the first letters of the first and last word', () => {
    expect(initialsOf('Bootstrap Admin')).toBe('BA');
    expect(initialsOf('saif ali khan')).toBe('SK');
  });

  it('uses one letter for a single word', () => {
    expect(initialsOf('saif')).toBe('S');
  });

  it('ignores extra spaces', () => {
    expect(initialsOf('  Saif   Ali  ')).toBe('SA');
  });

  it('gives a question mark for an empty name', () => {
    expect(initialsOf('   ')).toBe('?');
  });
});
