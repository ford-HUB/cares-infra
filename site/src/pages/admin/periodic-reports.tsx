import { useSearchParams } from 'react-router-dom'
import { PeriodicReportsTabs } from '../../components/periodic-reports/periodic-reports-tabs'
import {
  PERIODIC_REPORTS_PANEL_ID,
  PERIODIC_REPORT_TAB_PARAM,
  periodicReportTabId,
  periodicReportTabOf,
} from '../../constants/periodic-reports'
import { isCoordinatorRole, useAuthStore } from '../../store/auth-store'
import { AnnualReportPage } from './annual-report'
import { DepartmentFilesPage } from './department-files'
import { MonthlyReportsPage } from './monthly-reports'

/**
 * Monthly and annual reports under one sidebar item. The Monthly tab is what
 * each role had before: the director's report library, or a coordinator's
 * department files. The open tab is in the URL (`?tab=`).
 */
export function PeriodicReportsPage() {
  const [params, setParams] = useSearchParams()
  const tab = periodicReportTabOf(params.get(PERIODIC_REPORT_TAB_PARAM))
  const isCoordinator = isCoordinatorRole(useAuthStore((s) => s.user?.role ?? null))

  const monthly = isCoordinator ? <DepartmentFilesPage /> : <MonthlyReportsPage />

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="px-5 pt-4">
        <PeriodicReportsTabs
          value={tab}
          onChange={(next) => setParams({ [PERIODIC_REPORT_TAB_PARAM]: next })}
        />
      </div>
      <div
        role="tabpanel"
        id={PERIODIC_REPORTS_PANEL_ID}
        aria-labelledby={periodicReportTabId(tab)}
        className="min-h-0 flex-1"
      >
        {tab === 'annual' ? <AnnualReportPage /> : monthly}
      </div>
    </div>
  )
}
