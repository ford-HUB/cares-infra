import { Button } from '@/components/ui/button'
import { AnnualReport } from '../../components/annual-report/annual-report'
import { AnnualReportSkeleton } from '../../components/annual-report/annual-report-skeleton'
import { AnnualReportToolbar } from '../../components/annual-report/annual-report-toolbar'
import { ContentShell } from '../../components/portal/ui/content-shell'
import { ANNUAL_REPORT_ALL_DEPARTMENTS_LABEL } from '../../constants/annual-report'
import { useAnnualReport } from '../../hooks/use-annual-report'
import { DEPARTMENT_STATISTICS_DEPARTMENTS } from '../../services/department-statistics-service'

export function AnnualReportPage() {
  const {
    pending,
    report,
    year,
    departmentFilter,
    isCoordinator,
    loading,
    error,
    refreshing,
    refresh,
    download,
    changeYear,
    changeDepartment,
  } = useAnnualReport()

  if (pending) {
    return (
      <ContentShell>
        <AnnualReportSkeleton />
      </ContentShell>
    )
  }

  if (error && !report) {
    return (
      <ContentShell>
        <div className="flex h-64 flex-col items-center justify-center gap-4 text-center">
          <p className="text-gray-600">{error}</p>
          <Button type="button" onClick={() => void refresh()} disabled={refreshing}>
            Try again
          </Button>
        </div>
      </ContentShell>
    )
  }

  if (!report) return null

  const scopeLabel =
    report.department ??
    (isCoordinator ? 'No department set on your profile' : ANNUAL_REPORT_ALL_DEPARTMENTS_LABEL)

  return (
    <ContentShell>
      <AnnualReportToolbar
        scopeLabel={scopeLabel}
        generatedAt={report.generatedAt}
        year={year}
        years={report.availableYears}
        departmentFilter={
          isCoordinator
            ? undefined
            : {
                value: departmentFilter,
                options: DEPARTMENT_STATISTICS_DEPARTMENTS,
                onChange: changeDepartment,
              }
        }
        refreshing={refreshing || loading}
        canDownload={!loading}
        onYearChange={changeYear}
        onRefresh={() => void refresh()}
        onDownload={download}
      />
      <AnnualReport data={report} />
    </ContentShell>
  )
}
