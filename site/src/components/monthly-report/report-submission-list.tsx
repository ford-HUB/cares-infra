import { Paperclip, SlidersHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatRelativeTime } from '../../constants/formatting'
import { formatReportPeriodShort } from '../../constants/monthly-report'
import type { MonthlyReport, ReportDepartment } from '../../types/monthly-report'
import { DepartmentChip } from './ui/department-chip'
import { ReportSearchInput } from './ui/report-search-input'
import { ReportStatusBadge } from './ui/report-status-badge'
import { ReportSubmissionListSkeleton } from './ui/report-submission-list-skeleton'

interface ReportSubmissionListProps {
  reports: MonthlyReport[]
  loading: boolean
  initialized: boolean
  /** So an empty list isn't read as "no matches". */
  errored: boolean
  selectedId?: string
  onSelect: (report: MonthlyReport) => void
  search: string
  onSearchChange: (value: string) => void
  /** Empty means every department. */
  departments: ReportDepartment[]
  onOpenDepartmentFilter: () => void
}

export function ReportSubmissionList({
  reports,
  loading,
  initialized,
  errored,
  selectedId,
  onSelect,
  search,
  onSearchChange,
  departments,
  onOpenDepartmentFilter,
}: ReportSubmissionListProps) {
  const filtering = departments.length > 0

  const showSkeleton = !initialized || (loading && reports.length === 0)

  return (
    <div
      aria-busy={showSkeleton}
      className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl bg-white ring-1 ring-gray-200"
    >
      <div className="shrink-0 space-y-2 border-b border-gray-100 px-4 py-2.5">
        <p className="text-[11px] tracking-wider text-gray-500 uppercase">
          Submissions
        </p>
        <div className="flex items-center gap-2">
          <ReportSearchInput
            value={search}
            onChange={onSearchChange}
            label="Search submissions"
            placeholder="Search reference, title or coordinator"
            className="min-w-0 flex-1"
          />
          <button
            type="button"
            onClick={onOpenDepartmentFilter}
            aria-haspopup="dialog"
            aria-label={
              filtering
                ? `Filter by department, ${departments.length} selected`
                : 'Filter by department'
            }
            title={filtering ? departments.join(', ') : 'Filter by department'}
            className={cn(
              'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[13px] transition-colors focus-visible:ring-2 focus-visible:ring-[var(--cares-primary)] focus-visible:outline-none',
              filtering
                ? 'border-green-200 bg-green-50 text-green-800 hover:bg-green-100'
                : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50',
            )}
          >
            <SlidersHorizontal aria-hidden className="h-3.5 w-3.5" />
            {filtering ? (
              <span className="rounded-full bg-[var(--cares-primary)] px-1.5 text-[11px] font-semibold text-white tabular-nums">
                {departments.length}
              </span>
            ) : (
              <span className="hidden sm:inline">Department</span>
            )}
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {showSkeleton && <ReportSubmissionListSkeleton />}

        {!showSkeleton && reports.length === 0 && (
          <p className="px-4 py-10 text-center text-[13px] text-gray-500">
            {errored
              ? 'Submissions could not be loaded.'
              : 'No submissions match the current filters.'}
          </p>
        )}

        {!showSkeleton &&
          reports.map((report) => (
            <button
              key={report.id}
              type="button"
              aria-pressed={report.id === selectedId}
              onClick={() => onSelect(report)}
              className={cn(
                'relative flex w-full flex-col gap-1.5 border-b border-gray-100 px-4 py-3 text-left transition-colors',
                'focus-visible:ring-2 focus-visible:ring-[var(--cares-primary)] focus-visible:outline-none focus-visible:-outline-offset-2',
                // A green wash plus a solid bar on the left edge, so the open report is obvious at a glance.
                report.id === selectedId
                  ? 'bg-green-100/80 before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-green-600'
                  : 'hover:bg-gray-50',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2">
                  <DepartmentChip department={report.department} />
                  <span className="truncate text-[11px] text-gray-400 tabular-nums">
                    {report.reference}
                  </span>
                </span>
                <ReportStatusBadge status={report.status} />
              </div>

              <p className="truncate text-[13px] font-medium text-gray-900">
                {report.title}
              </p>

              <div className="flex items-center justify-between gap-2 text-[11px] text-gray-400">
                <span className="truncate">{report.submittedBy.name}</span>
                <span className="flex shrink-0 items-center gap-2 tabular-nums">
                  <span className="flex items-center gap-1">
                    <Paperclip className="h-3 w-3" />
                    {report.documents.length}
                  </span>
                  <span>{formatReportPeriodShort(report.period)}</span>
                </span>
              </div>

              <p className="text-[11px] text-gray-400">
                Submitted {formatRelativeTime(report.submittedAt)}
              </p>
            </button>
          ))}
      </div>
    </div>
  )
}
