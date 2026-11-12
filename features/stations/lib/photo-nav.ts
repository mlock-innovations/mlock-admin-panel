// The photo to show after pressing next (1) or previous (-1). It wraps around at both ends.
export function stepIndex(index: number, count: number, step: 1 | -1): number {
  if (count <= 0) return 0;
  return (index + step + count) % count;
}
