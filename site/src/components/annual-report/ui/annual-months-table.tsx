import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import {
  ANNUAL_MONTH_STATUS_LABELS,
  ANNUAL_MONTH_STATUS_STYLES,
  type AnnualMonthStatus,
} from '../../../constants/annual-report'
import { formatCurrency, formatNumber } from '../../../constants/formatting'
import type { AnnualMonth, AnnualTotals } from '../../../types/annual-report'
import { ChartCard } from '../../statistics/ui/chart-card'

interface AnnualMonthsTableProps {
  months: AnnualMonth[]
  totals: AnnualTotals
  approvedReports: number
}

const headerClass = 'px-3 py-2 text-[11px] font-medium tracking-wider text-gray-500 uppercase'
const cellClass = 'px-3 py-2 text-[13px] text-gray-700 tabular-nums'

/** The strongest state wins: an approved report covers the month even if another is pending. */
function monthStatus(month: AnnualMonth): AnnualMonthStatus {
  if (month.reportsApproved > 0) return 'approved'
  if (month.reportsPending > 0) return 'pending'
  if (month.reportsReturned > 0) return 'returned'
  return 'none'
}

export function AnnualMonthsTable({ months, totals, approvedReports }: AnnualMonthsTableProps) {
  return (
    <ChartCard
      title="Month by month"
      description="Events by start month; the last column is where that month's report stands."
    >
      <div className="-mx-1 overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse">
          <thead>
            <tr className="border-b border-gray-100 text-left">
              <th className={headerClass}>Month</th>
              <th className={`${headerClass} text-right`}>Events held</th>
              <th className={`${headerClass} text-right`}>Registered</th>
              <th className={`${headerClass} text-right`}>Attended</th>
              <th className={`${headerClass} text-right`}>Hours</th>
              <th className={`${headerClass} text-right`}>Donations</th>
              <th className={headerClass}>Monthly report</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {months.map((month) => {
              const status = monthStatus(month)
              return (
                <tr key={month.period} className="transition-colors hover:bg-gray-50">
                  <td className={`${cellClass} font-medium text-gray-900`}>{month.label}</td>
                  <td className={`${cellClass} text-right`}>{formatNumber(month.eventsHeld)}</td>
                  <td className={`${cellClass} text-right`}>{formatNumber(month.registrations)}</td>
                  <td className={`${cellClass} text-right`}>{formatNumber(month.attended)}</td>
                  <td className={`${cellClass} text-right`}>{formatNumber(month.serviceHours)}</td>
                  <td className={`${cellClass} text-right`}>{formatCurrency(month.donationsAmount)}</td>
                  <td className={cellClass}>
                    <Badge variant="outline" className={cn(ANNUAL_MONTH_STATUS_STYLES[status])}>
                      {ANNUAL_MONTH_STATUS_LABELS[status]}
                      {month.reportsApproved > 1 && ` · ${month.reportsApproved}`}
                    </Badge>
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-gray-200 font-semibold">
              <td className={`${cellClass} text-gray-900`}>Year</td>
              <td className={`${cellClass} text-right text-gray-900`}>{formatNumber(totals.eventsHeld)}</td>
              <td className={`${cellClass} text-right text-gray-900`}>{formatNumber(totals.registrations)}</td>
              <td className={`${cellClass} text-right text-gray-900`}>{formatNumber(totals.attended)}</td>
              <td className={`${cellClass} text-right text-gray-900`}>{formatNumber(totals.serviceHours)}</td>
              <td className={`${cellClass} text-right text-gray-900`}>{formatCurrency(totals.donationsAmount)}</td>
              <td className={`${cellClass} text-gray-900`}>{formatNumber(approvedReports)} approved</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </ChartCard>
  )
}
