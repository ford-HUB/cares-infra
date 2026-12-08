import { isCoordinatorRole, useAuthStore } from '../../store/auth-store'
import { DepartmentFilesPage } from './department-files'
import { MonthlyReportsPage } from './monthly-reports'

/**
 * The Annual tab of Periodic Reports: uploaded annual reports, in the same
 * views as monthly ones. A director gets the library of every college; a
 * coordinator gets their own department's files.
 */
export function AnnualReportPage() {
  const isCoordinator = isCoordinatorRole(useAuthStore((s) => s.user?.role ?? null))

  return isCoordinator ? (
    <DepartmentFilesPage periodType="annual" />
  ) : (
    <MonthlyReportsPage periodType="annual" />
  )
}
