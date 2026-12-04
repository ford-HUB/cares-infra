import { Download, Info, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ANNUAL_REPORT_NOTE } from '../../constants/annual-report'
import { STATISTICS_DEPARTMENT_ALL } from '../../constants/department-statistics'
import { formatRelativeTime } from '../../constants/formatting'

interface AnnualReportToolbarProps {
  /** A college name, or "All departments". */
  scopeLabel: string
  generatedAt: string | null
  year: number | null
  years: number[]
  /** Director view only; a coordinator's scope is fixed by their profile. */
  departmentFilter?: {
    value: string
    options: readonly string[]
    onChange: (department: string) => void
  }
  refreshing: boolean
  canDownload: boolean
  onYearChange: (year: number) => void
  onRefresh: () => void
  onDownload: () => void
}

export function AnnualReportToolbar({
  scopeLabel,
  generatedAt,
  year,
  years,
  departmentFilter,
  refreshing,
  canDownload,
  onYearChange,
  onRefresh,
  onDownload,
}: AnnualReportToolbarProps) {
  return (
    <div className="mb-4">
      <h1 className="text-xl leading-7 font-bold tracking-tight text-gray-900">
        Annual Report{year ? ` ${year}` : ''}
      </h1>
      <p className="mt-1 text-sm leading-5 text-gray-600">
        {scopeLabel} — the year in review: events, attendance, volunteers, donations and filed
        monthly reports.
      </p>
      <p className="mt-1 flex items-center gap-1.5 text-xs leading-4 text-gray-400">
        <Info aria-hidden className="h-3.5 w-3.5 shrink-0" />
        <span>
          {ANNUAL_REPORT_NOTE}
          {generatedAt && ` Updated ${formatRelativeTime(generatedAt)}.`}
        </span>
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Select
          value={year ? String(year) : undefined}
          onValueChange={(value) => onYearChange(Number(value))}
        >
          <SelectTrigger size="sm" className="w-28" aria-label="Year">
            <SelectValue placeholder="Year" />
          </SelectTrigger>
          <SelectContent>
            {years.map((option) => (
              <SelectItem key={option} value={String(option)}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {departmentFilter && (
          <Select value={departmentFilter.value} onValueChange={departmentFilter.onChange}>
            <SelectTrigger size="sm" className="w-56" aria-label="Department">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={STATISTICS_DEPARTMENT_ALL}>All departments</SelectItem>
              {departmentFilter.options.map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Button type="button" variant="outline" size="sm" onClick={onRefresh} disabled={refreshing}>
          <RefreshCw className={refreshing ? 'animate-spin' : ''} />
          Refresh
        </Button>
        <Button type="button" size="sm" onClick={onDownload} disabled={!canDownload}>
          <Download />
          Download PDF
        </Button>
      </div>
    </div>
  )
}
