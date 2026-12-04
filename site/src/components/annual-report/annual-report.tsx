import type { AnnualReport as AnnualReportData } from '../../types/annual-report'
import type { MonthlyActivity } from '../../types/department-statistics'
import { AttendanceOutcomesChart } from '../statistics/ui/attendance-outcomes-chart'
import { DepartmentActivityChart } from '../statistics/ui/department-activity-chart'
import { EventsByCategoryChart } from '../statistics/ui/events-by-category-chart'
import { EventsPerMonthChart } from '../statistics/ui/events-per-month-chart'
import { ParticipationTrendChart } from '../statistics/ui/participation-trend-chart'
import { TopEventsTable } from '../statistics/ui/top-events-table'
import { AnnualMonthsTable } from './ui/annual-months-table'
import { AnnualTotals } from './ui/annual-totals'
import { ApprovedReportsTable } from './ui/approved-reports-table'

/** Body of the page below the toolbar; reuses the statistics charts on a January–December axis. */
export function AnnualReport({ data }: { data: AnnualReportData }) {
  const monthly: MonthlyActivity[] = data.months.map((month) => ({
    period: month.period,
    label: month.label,
    eventsHeld: month.eventsHeld,
    registrations: month.registrations,
    attended: month.attended,
    serviceHours: month.serviceHours,
  }))

  return (
    <>
      <AnnualTotals totals={data.totals} />

      <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="min-w-0 lg:col-span-3">
          <ParticipationTrendChart monthly={monthly} />
        </div>
        <div className="min-w-0 lg:col-span-2">
          <EventsPerMonthChart monthly={monthly} />
        </div>
      </div>

      <div className="mb-4">
        <AnnualMonthsTable
          months={data.months}
          totals={data.totals}
          approvedReports={data.approvedReports.length}
        />
      </div>

      {data.departments.length > 0 && (
        <div className="mb-4">
          <DepartmentActivityChart departments={data.departments} />
        </div>
      )}

      <div className="mb-4 grid grid-cols-1 gap-4 *:min-w-0 lg:grid-cols-2">
        <AttendanceOutcomesChart categories={data.categories} />
        <EventsByCategoryChart categories={data.categories} />
      </div>

      <div className="mb-4">
        <TopEventsTable events={data.topEvents} />
      </div>

      <ApprovedReportsTable reports={data.approvedReports} />
    </>
  )
}
