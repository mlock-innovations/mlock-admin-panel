// The five parts of the revenue report the backend serves. The proxy route only forwards these.
export const REPORT_SECTIONS = ['summary', 'breakdown', 'customers', 'money-flow', 'export'] as const;

export type ReportSection = (typeof REPORT_SECTIONS)[number];

export function isReportSection(value: string): value is ReportSection {
  return (REPORT_SECTIONS as readonly string[]).includes(value);
}
