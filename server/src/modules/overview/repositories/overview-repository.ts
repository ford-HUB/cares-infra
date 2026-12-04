import { Injectable } from '@nestjs/common';
import {
  AttendanceStatus,
  CertificateDeploymentStatus,
  DonationStatus,
  EventStatus,
  MonthlyReportStatus,
  Prisma,
  RoleType,
  SupportTicketStatus,
  VerificationStatus,
} from '../../../infastructures/prisma/common/client';
import { PrismaService } from '../../../infastructures/prisma/prisma-service';
import { PORTAL_ROLE_TYPES } from '../../../shared/constants/portal-role-types';

export interface StatusCounts<S extends string> {
  byStatus: Partial<Record<S, number>>;
  total: number;
}

export interface AttendanceTotals extends StatusCounts<AttendanceStatus> {
  serviceHours: number;
}

export interface LiveAttendance {
  registered: number;
  checkedIn: number;
  completed: number;
}

/** Excludes resolved and closed. */
const OPEN_TICKET_STATUSES: SupportTicketStatus[] = [
  SupportTicketStatus.OPEN,
  SupportTicketStatus.IN_PROGRESS,
  SupportTicketStatus.UNDER_VERIFICATION,
  SupportTicketStatus.CLIENT_FEEDBACK,
];

/** Free-text departments, so matched case-insensitively against aliases. */
function departmentIn(aliases: string[]) {
  return { in: aliases, mode: Prisma.QueryMode.insensitive };
}

/** Counts and sums only. */
@Injectable()
export class OverviewRepository {
  constructor(private readonly prisma: PrismaService) {}

  countUsersByRole(role: RoleType, where: Prisma.UserWhereInput = {}) {
    return this.prisma.user.count({
      where: { ...where, role: { type: role } },
    });
  }

  countStaff() {
    return this.prisma.user.count({
      where: { role: { type: { in: [...PORTAL_ROLE_TYPES] } } },
    });
  }

  countVerifiedVolunteers() {
    return this.prisma.user.count({
      where: {
        role: { type: RoleType.VOLUNTEER },
        user_verifications: { some: { status: VerificationStatus.V } },
      },
    });
  }

  countVolunteersCreatedSince(since: Date, where: Prisma.UserWhereInput = {}) {
    return this.countUsersByRole(RoleType.VOLUNTEER, {
      ...where,
      createdAt: { gte: since },
    });
  }

  /** Matches any spelling of the college. */
  volunteersInDepartment(aliases: string[]): Prisma.UserWhereInput {
    return {
      user_school_info: {
        some: { department: { name: departmentIn(aliases) } },
      },
    };
  }

  eventsInDepartment(aliases: string[]): Prisma.EventWhereInput {
    return { department: departmentIn(aliases) };
  }

  /** Stored `status` is stale, so derived from timestamps like the portal grid; Cancelled kept. */
  async countEventsByStatus(
    now: Date,
    where: Prisma.EventWhereInput = {},
  ): Promise<StatusCounts<EventStatus>> {
    const notCancelled: Prisma.EventWhereInput = {
      ...where,
      status: { not: EventStatus.Cancelled },
    };
    const [cancelled, upcoming, ongoing, completed] = await Promise.all([
      this.prisma.event.count({
        where: { ...where, status: EventStatus.Cancelled },
      }),
      this.prisma.event.count({
        where: { ...notCancelled, event_started: { gt: now } },
      }),
      this.prisma.event.count({
        where: {
          ...notCancelled,
          event_started: { lte: now },
          event_ended: { gte: now },
        },
      }),
      this.prisma.event.count({
        where: { ...notCancelled, event_ended: { lt: now } },
      }),
    ]);
    return collectStatusCounts([
      [EventStatus.Cancelled, cancelled],
      [EventStatus.Upcoming, upcoming],
      [EventStatus.Ongoing, ongoing],
      [EventStatus.Completed, completed],
    ]);
  }

  /** Not cancelled; running at `now` or starting before `until`. Soonest first. */
  findLiveEvents(
    now: Date,
    until: Date,
    limit: number,
    where: Prisma.EventWhereInput = {},
  ) {
    return this.prisma.event.findMany({
      where: {
        ...where,
        status: { not: EventStatus.Cancelled },
        event_ended: { gte: now },
        event_started: { lt: until },
      },
      orderBy: { event_started: 'asc' },
      take: limit,
      select: {
        event_id: true,
        title: true,
        location: true,
        department: true,
        category: true,
        organizer_name: true,
        event_started: true,
        event_ended: true,
        max_participants: true,
        funds_donation: true,
        goods_donation: true,
      },
    });
  }

  /** Registrations, check-ins and credited attendance per event. */
  async liveAttendanceByEvent(eventIds: number[]) {
    if (eventIds.length === 0) return new Map<number, LiveAttendance>();
    const [statusGroups, checkedIn] = await Promise.all([
      this.prisma.eventAttendance.groupBy({
        by: ['event_id', 'status'],
        where: { event_id: { in: eventIds } },
        _count: { _all: true },
      }),
      this.prisma.eventAttendance.groupBy({
        by: ['event_id'],
        where: { event_id: { in: eventIds }, first_ping_at: { not: null } },
        _count: { _all: true },
      }),
    ]);
    const result = new Map<number, LiveAttendance>();
    const entry = (id: number) => {
      let row = result.get(id);
      if (!row) {
        row = { registered: 0, checkedIn: 0, completed: 0 };
        result.set(id, row);
      }
      return row;
    };
    for (const group of statusGroups) {
      const row = entry(group.event_id);
      row.registered += group._count._all;
      if (group.status === AttendanceStatus.COMPLETED) {
        row.completed += group._count._all;
      }
    }
    for (const group of checkedIn) {
      entry(group.event_id).checkedIn = group._count._all;
    }
    return result;
  }

  /** CONFIRMED donations per event: count and whole-peso total. */
  async confirmedDonationsByEvent(eventIds: number[]) {
    const result = new Map<number, { count: number; amount: number }>();
    if (eventIds.length === 0) return result;
    const groups = await this.prisma.donation.groupBy({
      by: ['event_id'],
      where: {
        event_id: { in: eventIds },
        status: DonationStatus.CONFIRMED,
      },
      _count: { _all: true },
      _sum: { amount: true },
    });
    for (const group of groups) {
      result.set(group.event_id, {
        count: group._count._all,
        amount: group._sum.amount ?? 0,
      });
    }
    return result;
  }

  countEventsStartingBetween(
    from: Date,
    to: Date,
    where: Prisma.EventWhereInput = {},
  ) {
    return this.prisma.event.count({
      where: {
        ...where,
        status: { not: EventStatus.Cancelled },
        event_started: { gte: from, lte: to },
      },
    });
  }

  async countAttendance(
    where: Prisma.EventAttendanceWhereInput = {},
  ): Promise<AttendanceTotals> {
    const [groups, hours] = await Promise.all([
      this.prisma.eventAttendance.groupBy({
        by: ['status'],
        where,
        _count: { _all: true },
      }),
      this.prisma.eventAttendance.aggregate({
        where: { ...where, status: AttendanceStatus.COMPLETED },
        _sum: { hours_rendered: true },
      }),
    ]);
    return {
      ...collectStatusCounts(
        groups.map((group) => [group.status, group._count._all]),
      ),
      serviceHours: hours._sum.hours_rendered ?? 0,
    };
  }

  /** The last write on a row is its verdict. */
  countAttendanceCompletedSince(
    since: Date,
    where: Prisma.EventAttendanceWhereInput = {},
  ) {
    return this.prisma.eventAttendance.count({
      where: {
        ...where,
        status: AttendanceStatus.COMPLETED,
        updatedAt: { gte: since },
      },
    });
  }

  countReportsUnderReview() {
    return this.prisma.monthlyReport.count({
      where: { status: MonthlyReportStatus.UNDER_REVIEW },
    });
  }

  async countReportsByStatus(
    where: Prisma.MonthlyReportWhereInput,
  ): Promise<StatusCounts<MonthlyReportStatus>> {
    const groups = await this.prisma.monthlyReport.groupBy({
      by: ['status'],
      where,
      _count: { _all: true },
    });
    return collectStatusCounts(
      groups.map((group) => [group.status, group._count._all]),
    );
  }

  countOpenSupportTickets() {
    return this.prisma.supportTicket.count({
      where: { status: { in: OPEN_TICKET_STATUSES } },
    });
  }

  countCertificatesDistributing() {
    return this.prisma.certificateDeployment.count({
      where: { status: CertificateDeploymentStatus.DISTRIBUTING },
    });
  }

  findRecentActivity(limit: number) {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: {
        audit_log_id: true,
        description: true,
        actor_name: true,
        category: true,
        outcome: true,
        createdAt: true,
      },
    });
  }

  findUserDepartment(userId: string) {
    return this.prisma.user.findUnique({
      where: { user_id: userId },
      select: { portal_department: true },
    });
  }
}

function collectStatusCounts<S extends string>(
  pairs: [S, number][],
): StatusCounts<S> {
  const byStatus: Partial<Record<S, number>> = {};
  let total = 0;
  for (const [status, count] of pairs) {
    byStatus[status] = count;
    total += count;
  }
  return { byStatus, total };
}
