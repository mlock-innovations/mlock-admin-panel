'use client';

import { RadioGroup as RadioGroupPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

export interface SegmentOption<V extends string> {
  value: V;
  label: string;
  disabled?: boolean;
  /** Shown on hover. Use it to say why an option is unavailable. */
  hint?: string;
}

interface SegmentedControlProps<V extends string> {
  value: V;
  onChange: (value: V) => void;
  options: readonly SegmentOption<V>[];
  ariaLabel: string;
  disabled?: boolean;
  className?: string;
}

// A row of buttons where exactly one is chosen. Built on a radio group, so the arrow keys move the choice.
export default function SegmentedControl<V extends string>({ value, onChange, options, ariaLabel, disabled, className }: SegmentedControlProps<V>) {
  return (
    <RadioGroupPrimitive.Root
      value={value}
      onValueChange={(next) => onChange(next as V)}
      aria-label={ariaLabel}
      disabled={disabled}
      orientation="horizontal"
      className={cn('inline-flex items-center gap-0.5 rounded-lg border border-border bg-muted/40 p-0.5', className)}
    >
      {options.map((option) => (
        <RadioGroupPrimitive.Item
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          title={option.hint}
          className={cn(
            'rounded-md px-3 py-1 text-xs font-medium text-muted-foreground transition-colors outline-none',
            'hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
            'disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-muted-foreground',
            'data-[state=checked]:bg-card data-[state=checked]:text-foreground data-[state=checked]:shadow-xs',
          )}
        >
          {option.label}
        </RadioGroupPrimitive.Item>
      ))}
    </RadioGroupPrimitive.Root>
  );
}
