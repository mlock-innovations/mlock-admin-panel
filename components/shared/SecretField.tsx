'use client';

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface SecretFieldProps {
  value: string | null | undefined;
  /** Names the secret for screen readers, e.g. "WiFi password". */
  label: string;
}

// Shows a secret as dots until the person chooses to reveal it.
// The dots are a fixed length so they do not hint at how long the secret is.
export default function SecretField({ value, label }: SecretFieldProps) {
  const [revealed, setRevealed] = useState(false);
  if (!value) return <span>{'\u2014'}</span>;

  return (
    <span className="inline-flex items-center gap-2">
      <span className="font-mono text-sm">{revealed ? value : '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022'}</span>
      <button
        type="button"
        aria-label={`${revealed ? 'Hide' : 'Show'} ${label}`}
        aria-pressed={revealed}
        onClick={() => setRevealed((current) => !current)}
        className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        {revealed ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </span>
  );
}
