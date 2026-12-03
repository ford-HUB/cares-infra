import { Injectable } from '@nestjs/common';
import {
  AttendanceStatus,
  MonthlyReportStatus,
  RoleType,
  type Prisma,
} from '../../../infastructures/prisma/common/client';
import { resolveDepartmentScope } from '../../../shared/constants/departments';
import {
  zonedMidnight,
  zonedWallClock,
} from '../../../shared/utils/zoned-date-utils';
import type {
  AnnualMonthDto,
  AnnualMonthlyReportDto,
  AnnualReportQueryDto,
  AnnualReportResponseDto,
} from '../dto/annual-report-site-dto';
import {
  StatisticsRepository,
  type StatisticsEvent,
} from '../repositories/statistics-repository';
import {
  ANNUAL_REPORT_MIN_YEAR,
  ANNUAL_REPORT_TOP_EVENTS,
} from '../validators/annual-report-site-validator';
import { STATISTICS_ALL } from '../validators/statistics-site-validator';
import {
  activeVolunteerIds,
  categoryActivity,
  departmentActivity,
  hoursOf,
  isCompleted,
  rate,
  round,
  topEvents,
} from './statistics-aggregates';

const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function periodOf(year: number, month: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

/**
 * The year in review, built on demand from live event data and the year's
 * monthly reports. It is a read-out, not a submission: nothing here enters the
 * report approval queue, and it carries no status of its own.
 */
@Injectable()
export class AnnualReportSiteService {
  constructor(private readonly repository: StatisticsRepository) {}

  /** Coordinators always see their own college; none set yields an empty year. */
  async getAnnualReport(
    userId: string,
    role: RoleType,
    query: AnnualReportQueryDto,
  ): Promise<AnnualReportResponseDto> {
    const now = new Date();
    const year = query.year ?? zonedWallClock(now).year;

    if (role === RoleType.COORDINATOR) {
      const user = await this.repository.findUserDepartment(userId);
      const department = user?.portal_department?.trim() || null;
      return this.build(year, department, userId, true, now, !department);
    }
    const department =
      query.department.toLowerCase() === STATISTICS_ALL
        ? null
        : query.department;
    return this.build(year, department, userId, false, now, false);
  }

  private async build(
    year: number,
    department: string | null,
    userId: string,
    isCoordinator: boolean,
    now: Date,
    /** Coordinator with no college: the shape, all zero. */
    empty: boolean,
  ): Promise<AnnualReportResponseDto> {
    const yearStart = zonedMidnight(year, 0, 1);
    const nextYearStart = zonedMidnight(year + 1, 0, 1);
    const periods = MONTH_LABELS.map((_, month) => periodOf(year, month));

    const scope = department ? resolveDepartmentScope(department) : null;
    const eventScope: Prisma.EventWhereInput = scope
      ? this.repository.eventsInDepartment(scope.aliases)
      : {};
    const volunteerScope: Prisma.UserWhereInput = scope
      ? this.repository.volunteersInDepartment(scope.aliases)
      : {};
    // Same rule as the statistics page: an unmatched coordinator falls back to
    // their own reports; a director picking an unmatched college gets none.
    const reportScope: Prisma.MonthlyReportWhereInput = !scope
      ? {}
      : scope.code
        ? { department: scope.code }
        : isCoordinator
          ? { submitted_by_user_id: userId }
          : { monthly_report_id: { in: [] } };

    const [
      events,
      cancelled,
      newVolunteers,
      donations,
      reports,
      availableYears,
    ] = empty
      ? [[], 0, 0, [], [], await this.availableYears(now)]
      : await Promise.all([
          this.repository.findEventsStartingBetween(
            yearStart,
            new Date(nextYearStart.getTime() - 1),
            eventScope,
          ),
          this.repository.countCancelledEventsBetween(
            yearStart,
            nextYearStart,
            eventScope,
          ),
          this.repository.countVolunteersCreatedBetween(
            yearStart,
            nextYearStart,
            volunteerScope,
          ),
          this.repository.findConfirmedDonationsForEventsBetween(
            yearStart,
            nextYearStart,
            eventScope,
          ),
          this.repository.findReportsForYear(periods, reportScope),
          this.availableYears(now),
        ]);

    const months = this.months(year, events, donations, reports, now);
    const attendances = events.flatMap((event) => event.attendances);
    const registrations = attendances.length;
    const attended = attendances.filter(isCompleted).length;
    const approved = reports.filter(
      (report) => report.status === MonthlyReportStatus.APPROVED,
    );

    return {
      year,
      department: empty ? null : department,
      available_years: availableYears,
      totals: {
        events_held: events.filter((event) => event.event_ended <= now).length,
        events_scheduled: events.filter((event) => event.event_ended > now)
          .length,
        events_cancelled: cancelled,
        registrations,
        attended,
        absent: attendances.filter(
          (row) => row.status === AttendanceStatus.ABSENT,
        ).length,
        attendance_rate: rate(attended, registrations),
        service_hours: round(
          attendances.reduce((sum, row) => sum + hoursOf(row), 0),
        ),
        active_volunteers: activeVolunteerIds(events).size,
        new_volunteers: newVolunteers,
        donations_confirmed: donations.length,
        donations_amount: donations.reduce((sum, row) => sum + row.amount, 0),
        beneficiaries_reported: approved.reduce(
          (sum, report) => sum + report.metric_beneficiaries,
          0,
        ),
      },
      months,
      categories: categoryActivity(events),
      departments: department ? [] : departmentActivity(events),
      top_events: topEvents(events, ANNUAL_REPORT_TOP_EVENTS),
      approved_reports: approved.map(
        (report): AnnualMonthlyReportDto => ({
          monthly_report_id: report.monthly_report_id,
          reference: report.reference,
          title: report.title,
          period: report.period,
          department: report.department,
          events: report.metric_events,
          volunteers: report.metric_volunteers,
          service_hours: report.metric_service_hours,
          beneficiaries: report.metric_beneficiaries,
          submitted_by_name: report.submitted_by_name,
          reviewer_name: report.reviewer_name,
          decided_at: report.decided_at?.toISOString() ?? null,
        }),
      ),
      generated_at: now.toISOString(),
    };
  }

  /** Twelve rows, January first, bucketed on the organizer's calendar. */
  private months(
    year: number,
    events: StatisticsEvent[],
    donations: { amount: number; event: { event_started: Date } }[],
    reports: { period: string; status: MonthlyReportStatus }[],
    now: Date,
  ): AnnualMonthDto[] {
    const rows = MONTH_LABELS.map(
      (label, month): AnnualMonthDto => ({
        period: periodOf(year, month),
        label,
        events_held: 0,
        registrations: 0,
        attended: 0,
        service_hours: 0,
        donations_amount: 0,
        reports_approved: 0,
        reports_pending: 0,
        reports_returned: 0,
      }),
    );
    const byPeriod = new Map(rows.map((row) => [row.period, row]));
    const rowOf = (date: Date) => {
      const { year: y, month } = zonedWallClock(date);
      return byPeriod.get(periodOf(y, month));
    };

    for (const event of events) {
      const row = rowOf(event.event_started);
      if (!row) continue;
      if (event.event_ended <= now) row.events_held += 1;
      row.registrations += event.attendances.length;
      row.attended += event.attendances.filter(isCompleted).length;
      row.service_hours = round(
        row.service_hours +
          event.attendances.reduce((sum, a) => sum + hoursOf(a), 0),
      );
    }
    for (const donation of donations) {
      const row = rowOf(donation.event.event_started);
      if (row) row.donations_amount += donation.amount;
    }
    for (const report of reports) {
      const row = byPeriod.get(report.period);
      if (!row) continue;
      if (report.status === MonthlyReportStatus.APPROVED) {
        row.reports_approved += 1;
      } else if (report.status === MonthlyReportStatus.RETURNED) {
        row.reports_returned += 1;
      } else {
        row.reports_pending += 1;
      }
    }
    return rows;
  }

  /** Current year back to the oldest event or report, newest first. */
  private async availableYears(now: Date): Promise<number[]> {
    const current = zonedWallClock(now).year;
    const { eventStart, reportPeriod } =
      await this.repository.findEarliestActivity();
    const candidates = [
      current,
      eventStart ? zonedWallClock(eventStart).year : current,
      reportPeriod ? Number(reportPeriod.slice(0, 4)) || current : current,
    ];
    const oldest = Math.max(ANNUAL_REPORT_MIN_YEAR, Math.min(...candidates));
    return Array.from(
      { length: current - oldest + 1 },
      (_, index) => current - index,
    );
  }
}
