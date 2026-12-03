import { Injectable } from '@nestjs/common';
import {
  DonationStatus,
  EventStatus,
  Prisma,
  RoleType,
} from '../../../infastructures/prisma/common/client';
import { PrismaService } from '../../../infastructures/prisma/prisma-service';

/** Free-text departments, so matched case-insensitively against aliases. */
function departmentIn(aliases: string[]) {
  return { in: aliases, mode: Prisma.QueryMode.insensitive };
}

/** The service buckets in memory: one window is small enough. */
@Injectable()
export class StatisticsRepository {
  constructor(private readonly prisma: PrismaService) {}

  eventsInDepartment(aliases: string[]): Prisma.EventWhereInput {
    return { department: departmentIn(aliases) };
  }

  /** Matches any spelling of the college. */
  volunteersInDepartment(aliases: string[]): Prisma.UserWhereInput {
    return {
      user_school_info: {
        some: { department: { name: departmentIn(aliases) } },
      },
    };
  }

  /** Non-cancelled, ordered by start so buckets come out in axis order. */
  findEventsStartingBetween(
    from: Date,
    to: Date,
    where: Prisma.EventWhereInput = {},
  ) {
    return this.prisma.event.findMany({
      where: {
        ...where,
        status: { not: EventStatus.Cancelled },
        event_started: { gte: from, lte: to },
      },
      orderBy: { event_started: 'asc' },
      select: {
        event_id: true,
        title: true,
        category: true,
        department: true,
        event_started: true,
        event_ended: true,
        attendances: {
          select: {
            user_id: true,
            status: true,
            hours_rendered: true,
            user: {
              select: {
                user_school_info: {
                  select: { year_level: { select: { name: true } } },
                  take: 1,
                },
              },
            },
          },
        },
      },
    });
  }

  /** Status only. */
  findReportsForPeriods(
    periods: string[],
    where: Prisma.MonthlyReportWhereInput,
  ) {
    return this.prisma.monthlyReport.findMany({
      where: { ...where, period: { in: periods } },
      select: { period: true, status: true },
    });
  }

  findVolunteerYearLevels(where: Prisma.UserWhereInput = {}) {
    return this.prisma.userSchoolInfo.findMany({
      where: { user: { ...where, role: { type: RoleType.VOLUNTEER } } },
      select: { user_id: true, year_level: { select: { name: true } } },
    });
  }

  /** Seed order, so the list is stable. */
  findYearLevels() {
    return this.prisma.yearLevel.findMany({
      orderBy: { createdAt: 'asc' },
      select: { name: true },
    });
  }

  /** Cancelled events starting in `[from, to)`. */
  countCancelledEventsBetween(
    from: Date,
    to: Date,
    where: Prisma.EventWhereInput = {},
  ) {
    return this.prisma.event.count({
      where: {
        ...where,
        status: EventStatus.Cancelled,
        event_started: { gte: from, lt: to },
      },
    });
  }

  /** Volunteer accounts created in `[from, to)`. */
  countVolunteersCreatedBetween(
    from: Date,
    to: Date,
    where: Prisma.UserWhereInput = {},
  ) {
    return this.prisma.user.count({
      where: {
        ...where,
        role: { type: RoleType.VOLUNTEER },
        createdAt: { gte: from, lt: to },
      },
    });
  }

  /** CONFIRMED donations to events starting in `[from, to)`, with the event start for monthly bucketing. */
  findConfirmedDonationsForEventsBetween(
    from: Date,
    to: Date,
    where: Prisma.EventWhereInput = {},
  ) {
    return this.prisma.donation.findMany({
      where: {
        status: DonationStatus.CONFIRMED,
        event: {
          ...where,
          status: { not: EventStatus.Cancelled },
          event_started: { gte: from, lt: to },
        },
      },
      select: { amount: true, event: { select: { event_started: true } } },
    });
  }

  /** Every status, so the year shows what is still pending; metrics for the approved ones. */
  findReportsForYear(periods: string[], where: Prisma.MonthlyReportWhereInput) {
    return this.prisma.monthlyReport.findMany({
      where: { ...where, period: { in: periods } },
      orderBy: [{ period: 'asc' }, { department: 'asc' }],
      select: {
        monthly_report_id: true,
        reference: true,
        title: true,
        period: true,
        department: true,
        status: true,
        metric_events: true,
        metric_volunteers: true,
        metric_service_hours: true,
        metric_beneficiaries: true,
        submitted_by_name: true,
        reviewer_name: true,
        decided_at: true,
      },
    });
  }

  /** Oldest event start and report period, so the year picker spans real activity. */
  async findEarliestActivity(): Promise<{
    eventStart: Date | null;
    reportPeriod: string | null;
  }> {
    const [event, report] = await Promise.all([
      this.prisma.event.findFirst({
        orderBy: { event_started: 'asc' },
        select: { event_started: true },
      }),
      this.prisma.monthlyReport.findFirst({
        orderBy: { period: 'asc' },
        select: { period: true },
      }),
    ]);
    return {
      eventStart: event?.event_started ?? null,
      reportPeriod: report?.period ?? null,
    };
  }

  findUserDepartment(userId: string) {
    return this.prisma.user.findUnique({
      where: { user_id: userId },
      select: { portal_department: true },
    });
  }
}

export type StatisticsEvent = Awaited<
  ReturnType<StatisticsRepository['findEventsStartingBetween']>
>[number];

export type StatisticsAttendance = StatisticsEvent['attendances'][number];
