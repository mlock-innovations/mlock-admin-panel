import { describe, expect, it } from 'vitest';
import { GLOSSARY, meaningOf } from '@/features/revenue/lib/glossary';

describe('glossary', () => {
  it('explains each term once, in a full sentence', () => {
    const terms = GLOSSARY.map((entry) => entry.term);
    expect(new Set(terms).size).toBe(terms.length);
    for (const entry of GLOSSARY) {
      expect(entry.meaning.length).toBeGreaterThan(30);
      expect(entry.meaning.endsWith('.')).toBe(true);
    }
  });

  it('looks a meaning up by term, and says nothing for an unknown term', () => {
    expect(meaningOf('Net revenue')).toContain('refunds');
    expect(meaningOf('Not a term')).toBe('');
  });
});
