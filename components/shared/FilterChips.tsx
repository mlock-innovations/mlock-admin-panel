'use client';

import { cn } from '@/lib/utils';
import { TONE_COLOR, type Tone } from './tone';

export interface ChipOption<V extends string> {
  value: V;
  label: string;
  count?: number;
  tone?: Tone;
}

interface FilterChipsProps<V extends string> {
  options: ChipOption<V>[];
  value: V;
  onChange: (value: V) => void;
  ariaLabel: string;
}

export default function FilterChips<V extends string>({ options, value, onChange, ariaLabel }: FilterChipsProps<V>) {
  return (
    <div role="group" aria-label={ariaLabel} className="flex flex-wrap items-center gap-2">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex h-8 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              selected
                ? 'border-primary bg-accent text-foreground'
                : 'border-border bg-transparent text-muted-foreground hover:bg-accent hover:text-foreground',
            )}
          >
            {option.tone ? (
              <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: TONE_COLOR[option.tone] }} />
            ) : null}
            {option.label}
            {option.count !== undefined ? <span className="tabular-nums opacity-70">{option.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
