import dayjs from 'dayjs'

/** Shown on the page and the PDF: the report is a read-out, not a submission. */
export const ANNUAL_REPORT_NOTE =
  'Generated from live event data and approved monthly reports. It is not submitted to the approval queue.'

export const ANNUAL_REPORT_ALL_DEPARTMENTS_LABEL = 'All departments'

export const ANNUAL_MONTH_STATUS_STYLES = {
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  returned: 'bg-red-50 text-red-700 border-red-200',
  none: 'bg-gray-50 text-gray-500 border-gray-200',
} as const

export type AnnualMonthStatus = keyof typeof ANNUAL_MONTH_STATUS_STYLES

export const ANNUAL_MONTH_STATUS_LABELS: Record<AnnualMonthStatus, string> = {
  approved: 'Approved',
  pending: 'Under review',
  returned: 'Returned',
  none: 'No report',
}

export const ANNUAL_TOTAL_SKELETONS = 6
export const ANNUAL_MONTH_ROWS = 12

/** `2026-03` → `Mar 2026` (table) or `March 2026` (PDF). */
export function formatReportPeriod(period: string, long = false): string {
  return dayjs(`${period}-01`).format(long ? 'MMMM YYYY' : 'MMM YYYY')
}
