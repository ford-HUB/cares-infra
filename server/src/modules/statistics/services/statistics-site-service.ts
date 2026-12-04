import { Injectable } from '@nestjs/common';
import {
  MonthlyReportStatus,
  RoleType,
  type Prisma,
} from '../../../infastructures/prisma/common/client';
import { resolveDepartmentScope } from '../../../shared/constants/departments';
import {
  startOfZonedMonth,
  zonedWallClock,
} from '../../../shared/utils/zoned-date-utils';
import type {
  MonthlyActivityDto,
  MonthlyReportActivityDto,
  StatisticSummaryDto,
  StatisticsQueryDto,
  StatisticsResponseDto,
  YearLevelParticipationDto,
} from '../dto/statistics-site-dto';
import {
  StatisticsRepository,
  type StatisticsEvent,
} from '../repositories/statistics-repository';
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
import {
  STATISTICS_ALL,
  STATISTICS_RANGE_MONTHS,
  STATISTICS_TOP_EVENTS,
} from '../validators/statistics-site-validator';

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

/** For volunteers with no year level. */
const UNKNOWN_YEAR_LEVEL = 'Unspecified';

/** Midnight on the 1st, `offset` months from `date`'s month, on the organizer's clock (not the host's UTC). */
function startOfMonth(date: Date, offset = 0): Date {
  return startOfZonedMonth(date, offset);
}

/** `YYYY-MM` of the organizer's calendar month, matching `MonthlyReport.period`. */
function periodKey(date: Date): string {
  const { year, month } = zonedWallClock(date);
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

function monthLabel(date: Date): string {
  return MONTH_LABELS[zonedWallClock(date).month];
}

/** Window sum plus monthly trend, vs the previous window. */
function summarise(current: number[], previous: number[]): StatisticSummaryDto {
  const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);
  return {
    value: sum(current),
    previous: previous.length ? sum(previous) : null,
    trend: current,
  };
}

interface MonthBucket {
  period: string;
  label: string;
  events: StatisticsEvent[];
}

/** Bucketed by start month; "held" also requires the event to have ended. Compared to the previous equal window. */
@Injectable()
export class StatisticsSiteService {
  constructor(private readonly repository: StatisticsRepository) {}

  /** Coordinators are always scoped to their college; none set yields an empty page. */
  async getStatistics(
    userId: string,
    role: RoleType,
    query: StatisticsQueryDto,
  ): Promise<StatisticsResponseDto> {
    if (role === RoleType.COORDINATOR) {
      const user = await this.repository.findUserDepartment(userId);
      const department = user?.portal_department?.trim() || null;
      return department
        ? this.build(department, query, userId, true)
        : this.empty(query);
    }
    const department =
      query.department.toLowerCase() === STATISTICS_ALL
        ? null
        : query.department;
    return this.build(department, query, userId, false);
  }

  private async build(
    department: string | null,
    query: StatisticsQueryDto,
    userId: string,
    isCoordinator: boolean,
  ): Promise<StatisticsResponseDto> {
    const now = new Date();
    const months = STATISTICS_RANGE_MONTHS[query.range];
    const currentStart = startOfMonth(now, -(months - 1));
    const previousStart = startOfMonth(now, -(months * 2 - 1));

    const scope = department ? resolveDepartmentScope(department) : null;
    const eventScope: Prisma.EventWhereInput = {
      ...(scope ? this.repository.eventsInDepartment(scope.aliases) : {}),
      ...(query.category.toLowerCase() === STATISTICS_ALL
        ? {}
        : { category: { equals: query.category, mode: 'insensitive' } }),
    };
    const volunteerScope: Prisma.UserWhereInput = scope
      ? this.repository.volunteersInDepartment(scope.aliases)
      : {};
    // Reports store the college as an enum. An unmatched coordinator falls back to their
    // own reports; a director filtering an unmatched college gets none, not their own.
    const reportScope: Prisma.MonthlyReportWhereInput = !scope
      ? {}
      : scope.code
        ? { department: scope.code }
        : isCoordinator
          ? { submitted_by_user_id: userId }
          : { monthly_report_id: { in: [] } };

    const currentPeriods = Array.from({ length: months }, (_, i) =>
      periodKey(startOfMonth(currentStart, i)),
    );

    const [events, reports, yearLevels, volunteerLevels] = await Promise.all([
      this.repository.findEventsStartingBetween(previousStart, now, eventScope),
      this.repository.findReportsForPeriods(currentPeriods, reportScope),
      this.repository.findYearLevels(),
      this.repository.findVolunteerYearLevels(volunteerScope),
    ]);

    const current = this.bucket(events, currentStart, months);
    const previous = this.bucket(events, previousStart, months, currentStart);
    const currentEvents = current.flatMap((bucket) => bucket.events);

    const monthly = current.map((bucket) => this.monthlyRow(bucket, now));
    const previousMonthly = previous.map((bucket) =>
      this.monthlyRow(bucket, now),
    );

    const activeVolunteers = (buckets: MonthBucket[]) =>
      buckets.map((bucket) => activeVolunteerIds(bucket.events).size);
    const attendanceRate = (rows: MonthlyActivityDto[]) =>
      rate(
        rows.reduce((sum, row) => sum + row.attended, 0),
        rows.reduce((sum, row) => sum + row.registrations, 0),
      );

    return {
      department,
      range: query.range,
      summary: {
        events_held: summarise(
          monthly.map((row) => row.events_held),
          previousMonthly.map((row) => row.events_held),
        ),
        active_volunteers: {
          // Distinct across the window, not a sum of monthly points.
          value: activeVolunteerIds(currentEvents).size,
          previous: activeVolunteerIds(
            previous.flatMap((bucket) => bucket.events),
          ).size,
          trend: activeVolunteers(current),
        },
        attendance_rate: {
          value: attendanceRate(monthly),
          previous: attendanceRate(previousMonthly),
          trend: monthly.map((row) => rate(row.attended, row.registrations)),
        },
        service_hours: summarise(
          monthly.map((row) => row.service_hours),
          previousMonthly.map((row) => row.service_hours),
        ),
      },
      monthly,
      categories: categoryActivity(currentEvents),
      reports: this.reports(current, reports),
      year_levels: this.yearLevels(
        yearLevels.map((level) => level.name),
        volunteerLevels,
        currentEvents,
      ),
      top_events: topEvents(currentEvents, STATISTICS_TOP_EVENTS),
      departments: department ? [] : departmentActivity(currentEvents),
      generated_at: now.toISOString(),
    };
  }

  /** For a coordinator with no college. */
  private empty(query: StatisticsQueryDto): StatisticsResponseDto {
    const now = new Date();
    const months = STATISTICS_RANGE_MONTHS[query.range];
    const buckets = this.bucket([], startOfMonth(now, -(months - 1)), months);
    const zero: StatisticSummaryDto = {
      value: 0,
      previous: null,
      trend: buckets.map(() => 0),
    };
    return {
      department: null,
      range: query.range,
      summary: {
        events_held: zero,
        active_volunteers: zero,
        attendance_rate: zero,
        service_hours: zero,
      },
      monthly: buckets.map((bucket) => this.monthlyRow(bucket, now)),
      categories: [],
      reports: this.reports(buckets, []),
      year_levels: [],
      top_events: [],
      departments: [],
      generated_at: now.toISOString(),
    };
  }

  private bucket(
    events: StatisticsEvent[],
    start: Date,
    months: number,
    end?: Date,
  ): MonthBucket[] {
    const buckets = Array.from({ length: months }, (_, i) => {
      const month = startOfMonth(start, i);
      return {
        period: periodKey(month),
        label: monthLabel(month),
        events: [] as StatisticsEvent[],
      };
    });
    const byPeriod = new Map(buckets.map((bucket) => [bucket.period, bucket]));
    for (const event of events) {
      if (event.event_started < start) continue;
      if (end && event.event_started >= end) continue;
      byPeriod.get(periodKey(event.event_started))?.events.push(event);
    }
    return buckets;
  }

  private monthlyRow(bucket: MonthBucket, now: Date): MonthlyActivityDto {
    const rows = bucket.events.flatMap((event) => event.attendances);
    return {
      period: bucket.period,
      label: bucket.label,
      events_held: bucket.events.filter((event) => event.event_ended <= now)
        .length,
      registrations: rows.length,
      attended: rows.filter(isCompleted).length,
      service_hours: round(rows.reduce((sum, row) => sum + hoursOf(row), 0)),
    };
  }

  private reports(
    buckets: MonthBucket[],
    rows: { period: string; status: MonthlyReportStatus }[],
  ): MonthlyReportActivityDto[] {
    return buckets.map((bucket) => {
      const outcomes = { approved: 0, under_review: 0, returned: 0 };
      for (const row of rows) {
        if (row.period !== bucket.period) continue;
        if (row.status === MonthlyReportStatus.APPROVED) outcomes.approved += 1;
        else if (row.status === MonthlyReportStatus.RETURNED)
          outcomes.returned += 1;
        else outcomes.under_review += 1;
      }
      return { period: bucket.period, label: bucket.label, outcomes };
    });
  }

  /** Empty levels list at zero so the chart keeps its shape. */
  private yearLevels(
    levels: string[],
    volunteers: { user_id: string; year_level: { name: string } }[],
    events: StatisticsEvent[],
  ): YearLevelParticipationDto[] {
    const active = activeVolunteerIds(events);
    const counts = new Map<string, { volunteers: number; active: number }>(
      levels.map((name) => [name, { volunteers: 0, active: 0 }]),
    );
    for (const volunteer of volunteers) {
      const name = volunteer.year_level.name || UNKNOWN_YEAR_LEVEL;
      const count = counts.get(name) ?? { volunteers: 0, active: 0 };
      count.volunteers += 1;
      if (active.has(volunteer.user_id)) count.active += 1;
      counts.set(name, count);
    }
    return [...counts.entries()].map(([year_level, count]) => ({
      year_level,
      ...count,
    }));
  }
}
