'use client';

import { CheckCircle2, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { TONE_SOFT_BG, TONE_TEXT } from '@/components/shared/tone';

interface SavedNoticeProps {
  message: string;
  onDismiss: () => void;
}

// How long the green notice stays before it goes away by itself.
const SHOW_MS = 5000;

// A short confirmation at the top of the page, such as "Saved changes to Finance."
export function SavedNotice({ message, onDismiss }: SavedNoticeProps) {
  const dismiss = useRef(onDismiss);
  useEffect(() => {
    dismiss.current = onDismiss;
  });
  useEffect(() => {
    const timer = setTimeout(() => dismiss.current(), SHOW_MS);
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <div role="status" className="mb-6 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium" style={{ background: TONE_SOFT_BG.success, color: TONE_TEXT.success }}>
      <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
      <span className="flex-1">{message}</span>
      <button type="button" aria-label="Dismiss" onClick={onDismiss} className="rounded-md p-1 opacity-80 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
