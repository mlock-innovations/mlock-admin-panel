'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus } from 'lucide-react';
import SearchInput from '@/components/shared/SearchInput';
import SectionCard from '@/components/shared/SectionCard';
import ToneTag from '@/components/shared/ToneTag';
import { Button } from '@/components/ui/button';
import { useCan } from '@/lib/use-can';
import { cn } from '@/lib/utils';
import type { AppFaq, FaqPayload } from '../types/app-content.types';
import { faqCounts, faqToPayload, filterFaqs, hasHindi, reorderAllowed } from '../lib/faq-form';
import { FaqPanel } from './FaqPanel';

interface FaqSectionProps {
  faqs: AppFaq[];
  onCreate: (payload: FaqPayload) => Promise<void>;
  onUpdate: (faqId: string, payload: FaqPayload) => Promise<void>;
  onDelete: (faqId: string) => Promise<void>;
  onMove: (faqId: string, direction: -1 | 1) => Promise<void>;
}

// The FAQ list: search, reorder, hide, edit and delete. Every change is saved straight away.
export function FaqSection({ faqs, onCreate, onUpdate, onDelete, onMove }: FaqSectionProps) {
  const canChange = useCan('app-content.change');
  const [panel, setPanel] = useState<{ faq: AppFaq | null } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [query, setQuery] = useState('');

  async function run(id: string, action: () => Promise<void>) {
    setBusyId(id);
    setActionError('');
    try {
      await action();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'That did not work. Try again.');
    } finally {
      setBusyId(null);
      setConfirmDeleteId(null);
    }
  }

  const counts = faqCounts(faqs);
  const shown = filterFaqs(faqs, query);
  const canMove = reorderAllowed(query);
  const editing = panel?.faq ?? null;

  return (
    <>
      <SectionCard
        title="Frequently asked questions"
        action={
          canChange ? (
            <Button type="button" size="sm" onClick={() => setPanel({ faq: null })}>
              <Plus aria-hidden="true" className="size-4" />
              Add FAQ
            </Button>
          ) : undefined
        }
      >
        <p className="text-xs text-muted-foreground">
          {counts.total} total, {counts.visible} visible in the app
          {counts.missingHindi > 0 ? ', ' + counts.missingHindi + ' without Hindi' : ''}
        </p>

        {faqs.length > 5 ? (
          <SearchInput className="mt-3 max-w-sm" value={query} onChange={setQuery} placeholder="Search questions and answers" ariaLabel="Search FAQs" />
        ) : null}

        {actionError ? (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {actionError}
          </p>
        ) : null}

        {faqs.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-foreground">No FAQs yet</p>
            <p className="mt-1 text-xs text-muted-foreground">The app hides the FAQ section until you add one.</p>
            {canChange ? (
              <Button type="button" size="sm" className="mt-4" onClick={() => setPanel({ faq: null })}>
                Add the first FAQ
              </Button>
            ) : null}
          </div>
        ) : shown.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">No FAQ matches your search.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {shown.map((faq) => {
              const position = faqs.indexOf(faq);
              const busy = busyId === faq.id;
              return (
                <li key={faq.id} className={cn('flex gap-4 py-4', busy && 'opacity-50')}>
                  <span className="w-5 shrink-0 pt-0.5 text-xs tabular-nums text-muted-foreground">{position + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">{faq.questionEn}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{faq.answerEn}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {!faq.isActive ? <ToneTag tone="warning">Hidden from the app</ToneTag> : null}
                      {hasHindi(faq) ? <ToneTag tone="success">Hindi added</ToneTag> : <ToneTag tone="neutral">Hindi missing</ToneTag>}
                    </div>
                  </div>
                  {canChange ? (
                    <div className="flex shrink-0 flex-wrap items-start justify-end gap-1.5">
                      <Button type="button" variant="outline" size="sm" aria-label={'Move up: ' + faq.questionEn} disabled={busy || !canMove || position === 0} onClick={() => void run(faq.id, () => onMove(faq.id, -1))}>
                        <ArrowUp aria-hidden="true" className="size-3.5" />
                      </Button>
                      <Button type="button" variant="outline" size="sm" aria-label={'Move down: ' + faq.questionEn} disabled={busy || !canMove || position === faqs.length - 1} onClick={() => void run(faq.id, () => onMove(faq.id, 1))}>
                        <ArrowDown aria-hidden="true" className="size-3.5" />
                      </Button>
                      <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setPanel({ faq })}>
                        Edit
                      </Button>
                      <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void run(faq.id, () => onUpdate(faq.id, { ...faqToPayload(faq), isActive: !faq.isActive }))}>
                        {faq.isActive ? 'Hide' : 'Show'}
                      </Button>
                      {confirmDeleteId === faq.id ? (
                        <>
                          <Button type="button" variant="outline" size="sm" className="text-destructive" disabled={busy} onClick={() => void run(faq.id, () => onDelete(faq.id))}>
                            Delete for good
                          </Button>
                          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setConfirmDeleteId(null)}>
                            Keep
                          </Button>
                        </>
                      ) : (
                        <Button type="button" variant="outline" size="sm" className="text-destructive" disabled={busy} onClick={() => setConfirmDeleteId(faq.id)}>
                          Delete
                        </Button>
                      )}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>

      {panel ? (
        <FaqPanel
          key={editing?.id ?? 'new'}
          faq={editing}
          onClose={() => setPanel(null)}
          onSave={(payload) => (editing ? onUpdate(editing.id, payload) : onCreate(payload))}
        />
      ) : null}
    </>
  );
}
