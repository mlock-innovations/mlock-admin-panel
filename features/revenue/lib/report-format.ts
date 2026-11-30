/** Paise as a short Indian amount for chart axes: ₹950, ₹1.5K, ₹2.5L (lakh), ₹1Cr (crore). */
export function formatRupeesCompact(paise: number): string {
  const sign = paise < 0 ? '-' : '';
  const rupees = Math.abs(paise) / 100;
  const trim = (value: number): string => String(Number(value.toFixed(1)));
  if (rupees >= 1e7) return `${sign}₹${trim(rupees / 1e7)}Cr`;
  if (rupees >= 1e5) return `${sign}₹${trim(rupees / 1e5)}L`;
  if (rupees >= 1e3) return `${sign}₹${trim(rupees / 1e3)}K`;
  return `${sign}₹${Math.round(rupees)}`;
}

function fixed(value: number): string {
  return String(Number(value.toFixed(2)));
}

/**
 * The path of a tiny line chart: lowest value at the bottom, highest at the top, flat in the middle when nothing changes.
 * Pass a range to draw several lines on one shared scale.
 */
export function sparklinePath(values: readonly number[], width: number, height: number, range?: { min: number; max: number }): string {
  if (values.length === 0) return '';
  const min = range ? range.min : Math.min(...values);
  const span = (range ? range.max : Math.max(...values)) - min;
  const y = (value: number): number => (span === 0 ? height / 2 : height - ((value - min) / span) * height);
  if (values.length === 1) return `M0,${fixed(height / 2)} L${fixed(width)},${fixed(height / 2)}`;
  return values.map((value, index) => `${index === 0 ? 'M' : 'L'}${fixed((index / (values.length - 1)) * width)},${fixed(y(value))}`).join(' ');
}
