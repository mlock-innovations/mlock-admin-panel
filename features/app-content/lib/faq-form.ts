import type { AppFaq, FaqPayload } from '../types/app-content.types';

export const FAQ_LIMITS = { questionMin: 5, questionMax: 300, answerMin: 5, answerMax: 2000 } as const;

/** The editor form for an existing FAQ. The backend stores empty Hindi as null, so the form uses ''. */
export function faqToPayload(faq: AppFaq): FaqPayload {
  return {
    questionEn: faq.questionEn,
    answerEn: faq.answerEn,
    questionHi: faq.questionHi ?? '',
    answerHi: faq.answerHi ?? '',
    isActive: faq.isActive,
  };
}

export function trimFaq(form: FaqPayload): FaqPayload {
  return {
    questionEn: form.questionEn.trim(),
    answerEn: form.answerEn.trim(),
    questionHi: form.questionHi.trim(),
    answerHi: form.answerHi.trim(),
    isActive: form.isActive,
  };
}

/** Returns the problem in plain words, or '' when the FAQ can be saved. */
export function validateFaq(form: FaqPayload): string {
  const f = trimFaq(form);
  if (f.questionEn.length < FAQ_LIMITS.questionMin || f.questionEn.length > FAQ_LIMITS.questionMax) return 'English question must be 5 to 300 characters.';
  if (f.answerEn.length < FAQ_LIMITS.answerMin || f.answerEn.length > FAQ_LIMITS.answerMax) return 'English answer must be 5 to 2000 characters.';
  if ((f.questionHi === '') !== (f.answerHi === '')) return 'Hindi needs both a question and an answer, or leave both empty.';
  if (f.questionHi.length > FAQ_LIMITS.questionMax) return 'Hindi question must be at most 300 characters.';
  if (f.answerHi.length > FAQ_LIMITS.answerMax) return 'Hindi answer must be at most 2000 characters.';
  return '';
}

export function hasHindi(faq: AppFaq): boolean {
  return (faq.questionHi ?? '').trim() !== '' && (faq.answerHi ?? '').trim() !== '';
}

/** Case-insensitive search across the English and Hindi question and answer. An empty search returns every FAQ. */
export function filterFaqs(faqs: AppFaq[], query: string): AppFaq[] {
  const q = query.trim().toLowerCase();
  if (q === '') return faqs;
  return faqs.filter((faq) => [faq.questionEn, faq.answerEn, faq.questionHi ?? '', faq.answerHi ?? ''].some((text) => text.toLowerCase().includes(q)));
}

export function faqCounts(faqs: AppFaq[]): { total: number; visible: number; missingHindi: number } {
  return {
    total: faqs.length,
    visible: faqs.filter((f) => f.isActive).length,
    missingHindi: faqs.filter((f) => !hasHindi(f)).length,
  };
}

/** Moving a FAQ up or down only makes sense on the full list, not while a search is hiding some of it. */
export function reorderAllowed(query: string): boolean {
  return query.trim() === '';
}
