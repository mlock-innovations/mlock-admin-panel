'use client';

import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface CopyableValueProps {
  value: string;
  /** Names the thing being copied for screen readers, e.g. "Razorpay payment ID". */
  label: string;
}

// A value in code type with a Copy button beside it, for ids and references.
export default function CopyableValue({ value, label }: CopyableValueProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      // The clipboard is not available (for example on an insecure page). The value stays visible to select by hand.
    }
  }

  return (
    <span className="flex items-center justify-between gap-2">
      <span className="min-w-0 font-mono text-xs break-all">{value}</span>
      <Button type="button" variant="ghost" size="sm" onClick={() => void copy()} aria-label={`Copy ${label}`}>
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {copied ? 'Copied' : 'Copy'}
      </Button>
    </span>
  );
}
