import { STATISTICS_DEPARTMENT_ALL } from '../constants/department-statistics'
import type { AnnualReport } from '../types/annual-report'
import type { ReportDepartment } from '../types/monthly-report'
import type { ApiResponse } from '../types/portal-roles'
import { apiClient, parseApiError } from './api-client'

interface AnnualReportApiResponse {
  year: number
  department: string | null
  available_years: number[]
  totals: {
    events_held: number
    events_scheduled: number
    events_cancelled: number
    registrations: number
    attended: number
    absent: number
    attendance_rate: number
    service_hours: number
    active_volunteers: number
    new_volunteers: number
    donations_confirmed: number
    donations_amount: number
    beneficiaries_reported: number
  }
  months: {
    period: string
    label: string
    events_held: number
    registrations: number
    attended: number
    service_hours: number
    donations_amount: number
    reports_approved: number
    reports_pending: number
    reports_returned: number
  }[]
  categories: {
    category: string
    events: number
    registrations: number
    outcomes: { completed: number; pending: number; absent: number }
  }[]
  departments: {
    department: string
    events: number
    registrations: number
    attended: number
    service_hours: number
  }[]
  top_events: {
    event_id: number
    title: string
    category: string
    date: string
    registrations: number
    attended: number
    service_hours: number
  }[]
  approved_reports: {
    monthly_report_id: string
    reference: string
    title: string
    period: string
    department: ReportDepartment
    events: number
    volunteers: number
    service_hours: number
    beneficiaries: number
    submitted_by_name: string
    reviewer_name: string | null
    decided_at: string | null
  }[]
  generated_at: string
}

function mapAnnualReport(data: AnnualReportApiResponse): AnnualReport {
  const { totals } = data
  return {
    year: data.year,
    department: data.department,
    availableYears: data.available_years,
    totals: {
      eventsHeld: totals.events_held,
      eventsScheduled: totals.events_scheduled,
      eventsCancelled: totals.events_cancelled,
      registrations: totals.registrations,
      attended: totals.attended,
      absent: totals.absent,
      attendanceRate: totals.attendance_rate,
      serviceHours: totals.service_hours,
      activeVolunteers: totals.active_volunteers,
      newVolunteers: totals.new_volunteers,
      donationsConfirmed: totals.donations_confirmed,
      donationsAmount: totals.donations_amount,
      beneficiariesReported: totals.beneficiaries_reported,
    },
    months: data.months.map((month) => ({
      period: month.period,
      label: month.label,
      eventsHeld: month.events_held,
      registrations: month.registrations,
      attended: month.attended,
      serviceHours: month.service_hours,
      donationsAmount: month.donations_amount,
      reportsApproved: month.reports_approved,
      reportsPending: month.reports_pending,
      reportsReturned: month.reports_returned,
    })),
    categories: data.categories.map((category) => ({
      category: category.category,
      events: category.events,
      registrations: category.registrations,
      outcomes: { ...category.outcomes },
    })),
    departments: data.departments.map((department) => ({
      department: department.department,
      events: department.events,
      registrations: department.registrations,
      attended: department.attended,
      serviceHours: department.service_hours,
    })),
    topEvents: data.top_events.map((event) => ({
      id: String(event.event_id),
      title: event.title,
      category: event.category,
      date: event.date,
      registrations: event.registrations,
      attended: event.attended,
      serviceHours: event.service_hours,
    })),
    approvedReports: data.approved_reports.map((report) => ({
      id: report.monthly_report_id,
      reference: report.reference,
      title: report.title,
      period: report.period,
      department: report.department,
      events: report.events,
      volunteers: report.volunteers,
      serviceHours: report.service_hours,
      beneficiaries: report.beneficiaries,
      submittedBy: report.submitted_by_name,
      reviewerName: report.reviewer_name,
      decidedAt: report.decided_at,
    })),
    generatedAt: data.generated_at,
  }
}

/** `department` null reads every college; coordinators are scoped server-side regardless. */
export async function getAnnualReport(
  year: number | null,
  department: string | null,
): Promise<ApiResponse<AnnualReport>> {
  try {
    const { data: body } = await apiClient.get<{ ok: true; data: AnnualReportApiResponse }>(
      '/api/v1/statistics/annual',
      {
        params: {
          ...(year ? { year } : {}),
          department: department ?? STATISTICS_DEPARTMENT_ALL,
        },
      },
    )
    return { success: true, data: mapAnnualReport(body.data) }
  } catch (error) {
    return { success: false, message: parseApiError(error), data: null }
  }
}
