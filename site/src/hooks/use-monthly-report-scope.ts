import { useEffect, useMemo, useState } from 'react'
import {
  PERIOD_FILTER_ALL,
  type PeriodFilter,
} from '../constants/monthly-report'
import { useMonthlyReportStore } from '../store/monthly-report-store'
import type { ReportPeriodType } from '../types/monthly-report'

/**
 * Shared store keeps queue and library in step without refetching. With a
 * `periodType`, only monthly or only annual reports are in scope.
 */
export function useMonthlyReportScope(periodType?: ReportPeriodType) {
  const allReports = useMonthlyReportStore((s) => s.reports)
  const reports = useMemo(
    () =>
      periodType
        ? allReports.filter((report) => report.periodType === periodType)
        : allReports,
    [allReports, periodType],
  )
  const loading = useMonthlyReportStore((s) => s.loading)
  const initialized = useMonthlyReportStore((s) => s.initialized)
  const error = useMonthlyReportStore((s) => s.error)
  const fetchReports = useMonthlyReportStore((s) => s.fetchReports)

  const [search, setSearch] = useState('')
  const [period, setPeriod] = useState<PeriodFilter>(PERIOD_FILTER_ALL)

  useEffect(() => {
    void fetchReports()
  }, [fetchReports])

  const periods = useMemo(
    () => [...new Set(reports.map((report) => report.period))].sort().reverse(),
    [reports],
  )

  const scoped = useMemo(() => {
    const term = search.trim().toLowerCase()

    return reports.filter((report) => {
      const matchesPeriod = period === PERIOD_FILTER_ALL || report.period === period
      const matchesSearch =
        !term ||
        report.reference.toLowerCase().includes(term) ||
        report.title.toLowerCase().includes(term) ||
        report.department.toLowerCase().includes(term) ||
        report.submittedBy.name.toLowerCase().includes(term)
      return matchesPeriod && matchesSearch
    })
  }, [reports, period, search])

  return {
    reports,
    scoped,
    periods,
    period,
    setPeriod,
    search,
    setSearch,
    loading,
    initialized,
    error,
    fetchReports,
  }
}
