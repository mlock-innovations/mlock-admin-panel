import type { ReactNode } from 'react';
import { TONE_SOFT_BG, TONE_TEXT, type Tone } from './tone';

interface ToneTagProps {
  tone: Tone;
  children: ReactNode;
}

// A soft tinted tag: pale background, coloured text.
export default function ToneTag({ tone, children }: ToneTagProps) {
  return (
    <span
      className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium"
      style={{ background: TONE_SOFT_BG[tone], color: TONE_TEXT[tone] }}
    >
      {children}
    </span>
  );
}
