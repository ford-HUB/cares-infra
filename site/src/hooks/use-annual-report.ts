import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { isCoordinatorRole, useAuthStore } from '../store/auth-store'
import { useAnnualReportStore } from '../store/annual-report-store'
import { exportAnnualReportPdf } from '../utils/export-annual-report-pdf'

export function useAnnualReport() {
  const role = useAuthStore((s) => s.user?.role ?? null)
  const isCoordinator = isCoordinatorRole(role)
  const report = useAnnualReportStore((s) => s.report)
  const year = useAnnualReportStore((s) => s.year)
  const departmentFilter = useAnnualReportStore((s) => s.departmentFilter)
  const loading = useAnnualReportStore((s) => s.loading)
  const initialized = useAnnualReportStore((s) => s.initialized)
  const error = useAnnualReportStore((s) => s.error)
  const fetchReport = useAnnualReportStore((s) => s.fetchReport)
  const setYear = useAnnualReportStore((s) => s.setYear)
  const setDepartmentFilter = useAnnualReportStore((s) => s.setDepartmentFilter)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    void fetchReport()
  }, [fetchReport])

  const refresh = useCallback(async () => {
    setRefreshing(true)
    await fetchReport()
    setRefreshing(false)
  }, [fetchReport])

  const download = useCallback(() => {
    if (!report) return
    try {
      exportAnnualReportPdf(report)
    } catch {
      toast.error('The PDF could not be generated')
    }
  }, [report])

  return {
    pending: !initialized,
    report,
    year,
    departmentFilter,
    isCoordinator,
    loading,
    error,
    refreshing,
    refresh,
    download,
    changeYear: (next: number) => void setYear(next),
    changeDepartment: (next: string) => void setDepartmentFilter(next),
  }
}
