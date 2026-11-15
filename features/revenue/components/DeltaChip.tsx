import { ArrowDownRight, ArrowUpRight, Minus, Sparkles } from 'lucide-react';
import { TONE_SOFT_BG, TONE_TEXT } from '@/components/shared/tone';
import { changeTone, describeChange } from '../lib/report-math';

interface DeltaChipProps {
  current: number;
  previous: number;
  /** false for figures where a rise is bad, such as refunds. */
  upIsGood?: boolean;
  label?: string;
}

// How a figure moved against the previous period: an arrow, the percentage, and a colour that says good or bad.
export default function DeltaChip({ current, previous, upIsGood = true, label = 'vs previous period' }: DeltaChipProps) {
  const change = describeChange(current, previous);
  const tone = changeTone(change.direction, upIsGood);
  const Icon = change.direction === 'up' ? ArrowUpRight : change.direction === 'down' ? ArrowDownRight : change.direction === 'new' ? Sparkles : Minus;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
      <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium" style={{ background: TONE_SOFT_BG[tone], color: TONE_TEXT[tone] }}>
        <Icon className="size-3.5" aria-hidden="true" />
        {change.text}
      </span>
      <span className="text-muted-foreground">{label}</span>
    </span>
  );
}
