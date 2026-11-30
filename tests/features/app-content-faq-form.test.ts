import { describe, expect, it } from 'vitest';
import type { AppFaq, FaqPayload } from '@/features/app-content/types/app-content.types';
import { faqCounts, faqToPayload, filterFaqs, hasHindi, reorderAllowed, trimFaq, validateFaq } from '@/features/app-content/lib/faq-form';

// The rules for the FAQ list and the FAQ editor.

function makeFaq(overrides: Partial<AppFaq> = {}): AppFaq {
  return {
    id: 'faq-1',
    questionEn: 'How do I book a locker?',
    answerEn: 'Open the Home tab and pick a station.',
    questionHi: null,
    answerHi: null,
    sortOrder: 1,
    isActive: true,
    createdAt: '2026-10-01T00:00:00Z',
    updatedAt: '2026-10-01T00:00:00Z',
    ...overrides,
  };
}

const valid: FaqPayload = { questionEn: 'How do I book a locker?', answerEn: 'Open the Home tab and pick a station.', questionHi: '', answerHi: '', isActive: true };

describe('faqToPayload', () => {
  it('turns missing Hindi into empty text, which is what the backend expects', () => {
    expect(faqToPayload(makeFaq())).toEqual(valid);
  });

  it('keeps the Hindi text and the visibility', () => {
    const payload = faqToPayload(makeFaq({ questionHi: 'प्रश्न', answerHi: 'उत्तर', isActive: false }));
    expect(payload).toMatchObject({ questionHi: 'प्रश्न', answerHi: 'उत्तर', isActive: false });
  });
});

describe('validateFaq', () => {
  it('accepts a valid FAQ with or without Hindi', () => {
    expect(validateFaq(valid)).toBe('');
    expect(validateFaq({ ...valid, questionHi: 'प्रश्न है', answerHi: 'उत्तर है' })).toBe('');
  });

  it('rejects an English question that is too short or too long', () => {
    expect(validateFaq({ ...valid, questionEn: 'Hi?' })).toMatch(/English question/);
    expect(validateFaq({ ...valid, questionEn: 'x'.repeat(301) })).toMatch(/English question/);
  });

  it('rejects an English answer that is too short or too long', () => {
    expect(validateFaq({ ...valid, answerEn: 'ok' })).toMatch(/English answer/);
    expect(validateFaq({ ...valid, answerEn: 'x'.repeat(2001) })).toMatch(/English answer/);
  });

  it('does not count spaces around the text', () => {
    expect(validateFaq({ ...valid, questionEn: '   ab   ' })).toMatch(/English question/);
  });

  it('needs both Hindi fields or neither', () => {
    expect(validateFaq({ ...valid, questionHi: 'प्रश्न है' })).toMatch(/both/);
    expect(validateFaq({ ...valid, answerHi: 'उत्तर है' })).toMatch(/both/);
  });

  it('limits the Hindi text', () => {
    expect(validateFaq({ ...valid, questionHi: 'x'.repeat(301), answerHi: 'उत्तर' })).toMatch(/Hindi question/);
    expect(validateFaq({ ...valid, questionHi: 'प्रश्न', answerHi: 'x'.repeat(2001) })).toMatch(/Hindi answer/);
  });
});

describe('trimFaq', () => {
  it('trims every text field and keeps the visibility', () => {
    expect(trimFaq({ ...valid, questionEn: ' Q? Q? ', answerEn: ' A answer ', isActive: false })).toMatchObject({ questionEn: 'Q? Q?', answerEn: 'A answer', isActive: false });
  });
});

describe('hasHindi', () => {
  it('is true only when both the Hindi question and answer are there', () => {
    expect(hasHindi(makeFaq({ questionHi: 'प्रश्न', answerHi: 'उत्तर' }))).toBe(true);
    expect(hasHindi(makeFaq({ questionHi: 'प्रश्न', answerHi: null }))).toBe(false);
    expect(hasHindi(makeFaq())).toBe(false);
    expect(hasHindi(makeFaq({ questionHi: '  ', answerHi: '  ' }))).toBe(false);
  });
});

describe('filterFaqs', () => {
  const faqs = [
    makeFaq({ id: 'a', questionEn: 'How do I book a locker?', answerEn: 'Open the Home tab.' }),
    makeFaq({ id: 'b', questionEn: 'Can I cancel my booking?', answerEn: 'Yes, from the Bookings tab.' }),
    makeFaq({ id: 'c', questionEn: 'Is my wallet safe?', answerEn: 'Yes.', questionHi: 'वॉलेट सुरक्षित है?', answerHi: 'हाँ' }),
  ];

  it('returns every FAQ, in the same order, for an empty search', () => {
    expect(filterFaqs(faqs, '')).toEqual(faqs);
    expect(filterFaqs(faqs, '   ')).toEqual(faqs);
  });

  it('matches the question, ignoring capital letters', () => {
    expect(filterFaqs(faqs, 'CANCEL').map((f) => f.id)).toEqual(['b']);
  });

  it('matches the answer', () => {
    expect(filterFaqs(faqs, 'home tab').map((f) => f.id)).toEqual(['a']);
  });

  it('matches the Hindi text', () => {
    expect(filterFaqs(faqs, 'सुरक्षित').map((f) => f.id)).toEqual(['c']);
  });

  it('returns nothing when nothing matches', () => {
    expect(filterFaqs(faqs, 'refund policy')).toEqual([]);
  });
});

describe('faqCounts', () => {
  it('counts the total, the ones visible in the app and the ones without Hindi', () => {
    const faqs = [
      makeFaq({ id: 'a' }),
      makeFaq({ id: 'b', isActive: false }),
      makeFaq({ id: 'c', questionHi: 'प्रश्न', answerHi: 'उत्तर' }),
    ];
    expect(faqCounts(faqs)).toEqual({ total: 3, visible: 2, missingHindi: 2 });
  });
});

describe('reorderAllowed', () => {
  it('is on for an empty search and off while searching, because moving inside a filtered list is confusing', () => {
    expect(reorderAllowed('')).toBe(true);
    expect(reorderAllowed('  ')).toBe(true);
    expect(reorderAllowed('cancel')).toBe(false);
  });
});
