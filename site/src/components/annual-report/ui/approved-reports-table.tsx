import { formatReportPeriod } from '../../../constants/annual-report'
import { formatDateShort, formatNumber } from '../../../constants/formatting'
import { DEPARTMENT_LABELS } from '../../../constants/monthly-report'
import type { AnnualMonthlyReport } from '../../../types/annual-report'
import { ChartCard } from '../../statistics/ui/chart-card'

const headerClass = 'px-3 py-2 text-[11px] font-medium tracking-wider text-gray-500 uppercase'
const cellClass = 'px-3 py-2 text-[13px] text-gray-700'

export function ApprovedReportsTable({ reports }: { reports: AnnualMonthlyReport[] }) {
  return (
    <ChartCard
      title="Approved monthly reports"
      description="What each college filed and the director approved during the year."
      aside={
        <p className="text-lg leading-tight font-semibold text-gray-900 tabular-nums">
          {formatNumber(reports.length)}
        </p>
      }
    >
      {reports.length === 0 ? (
        <p className="rounded-lg bg-gray-50 px-3 py-4 text-center text-[13px] text-gray-500">
          No monthly report has been approved for this year yet.
        </p>
      ) : (
        <div className="-mx-1 overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse">
            <thead>
              <tr className="border-b border-gray-100 text-left">
                <th className={headerClass}>Report</th>
                <th className={headerClass}>Month</th>
                <th className={`${headerClass} text-right`}>Events</th>
                <th className={`${headerClass} text-right`}>Volunteers</th>
                <th className={`${headerClass} text-right`}>Hours</th>
                <th className={`${headerClass} text-right`}>Beneficiaries</th>
                <th className={headerClass}>Approved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {reports.map((report) => (
                <tr key={report.id} className="transition-colors hover:bg-gray-50">
                  <td className={`${cellClass} max-w-[260px]`}>
                    <p className="truncate font-medium text-gray-900" title={report.title}>
                      {report.title}
                    </p>
                    <p
                      className="truncate text-[11px] text-gray-400"
                      title={DEPARTMENT_LABELS[report.department]}
                    >
                      {report.reference} · {report.department}
                    </p>
                  </td>
                  <td className={`${cellClass} tabular-nums`}>
                    {formatReportPeriod(report.period)}
                  </td>
                  <td className={`${cellClass} text-right tabular-nums`}>{formatNumber(report.events)}</td>
                  <td className={`${cellClass} text-right tabular-nums`}>{formatNumber(report.volunteers)}</td>
                  <td className={`${cellClass} text-right tabular-nums`}>{formatNumber(report.serviceHours)}</td>
                  <td className={`${cellClass} text-right tabular-nums`}>{formatNumber(report.beneficiaries)}</td>
                  <td className={`${cellClass} text-[12px] text-gray-500`}>
                    {report.reviewerName ?? '—'}
                    {report.decidedAt && (
                      <span className="block text-[11px] text-gray-400">
                        {formatDateShort(report.decidedAt)}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </ChartCard>
  )
}
