import type {
  CategoryActivity,
  DepartmentActivity,
  TopEvent,
} from './department-statistics'
import type { ReportDepartment } from './monthly-report'

export interface AnnualTotals {
  /** Started in the year and already ended. */
  eventsHeld: number
  /** Started in the year, not ended yet. */
  eventsScheduled: number
  eventsCancelled: number
  registrations: number
  attended: number
  absent: number
  /** Percent, one decimal. */
  attendanceRate: number
  serviceHours: number
  activeVolunteers: number
  newVolunteers: number
  donationsConfirmed: number
  /** Whole pesos. */
  donationsAmount: number
  /** From approved monthly reports. */
  beneficiariesReported: number
}

export interface AnnualMonth {
  period: string
  label: string
  eventsHeld: number
  registrations: number
  attended: number
  serviceHours: number
  donationsAmount: number
  reportsApproved: number
  reportsPending: number
  reportsReturned: number
}

export interface AnnualMonthlyReport {
  id: string
  reference: string
  title: string
  period: string
  department: ReportDepartment
  events: number
  volunteers: number
  serviceHours: number
  beneficiaries: number
  submittedBy: string
  reviewerName: string | null
  decidedAt: string | null
}

/** Generated on demand from the year's data; never a queue submission. */
export interface AnnualReport {
  year: number
  /** Null means every department. */
  department: string | null
  /** Newest first. */
  availableYears: number[]
  totals: AnnualTotals
  months: AnnualMonth[]
  categories: CategoryActivity[]
  departments: DepartmentActivity[]
  topEvents: TopEvent[]
  approvedReports: AnnualMonthlyReport[]
  generatedAt: string
}
