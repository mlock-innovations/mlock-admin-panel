import { COLORS } from '@/utils/constants';
import { sparklinePath } from '../lib/report-format';

interface SparklineProps {
  values: readonly number[];
  /** A second, quieter line on the same scale, such as the previous period. */
  previous?: readonly number[];
  label: string;
  /** A pixel width, or '100%' to fill the space it sits in. */
  width?: number | string;
  height?: number;
}

const VIEW_WIDTH = 200;
const VIEW_HEIGHT = 60;
const INSET = 3;

// A small line that shows the shape of a figure over the period, with no axes. It stretches to the width it is given,
// and the lines stay 2px thick however far they stretch.
export default function Sparkline({ values, previous, label, width = '100%', height = 48 }: SparklineProps) {
  if (values.length === 0) return null;
  const all = [...values, ...(previous ?? [])];
  const range = { min: Math.min(...all), max: Math.max(...all) };
  const inner = { width: VIEW_WIDTH - INSET * 2, height: VIEW_HEIGHT - INSET * 2 };
  const common = { fill: 'none', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', vectorEffect: 'non-scaling-stroke', transform: `translate(${INSET},${INSET})` } as const;

  return (
    <svg viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} preserveAspectRatio="none" role="img" aria-label={label} style={{ width, height, overflow: 'visible' }}>
      {previous && previous.length > 1 ? <path d={sparklinePath(previous, inner.width, inner.height, range)} stroke={COLORS.textGhost} {...common} /> : null}
      <path d={sparklinePath(values, inner.width, inner.height, range)} stroke={COLORS.accent} {...common} />
    </svg>
  );
}
