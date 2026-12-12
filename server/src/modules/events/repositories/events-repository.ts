import { Injectable } from '@nestjs/common';
import {
  AttendanceStatus,
  DonationKind,
  DonationStatus,
  EventParticipationRole,
  EventRoleApproval,
  EventStatus,
  Prisma,
  RoleType,
  UserRequestKind,
} from '../../../infastructures/prisma/common/client';
import { PrismaService } from '../../../infastructures/prisma/prisma-service';
import { PersistEventDto } from '../dto/events-site-dto';
import { eventAudienceWhere } from '../../../shared/utils/event-audience';

/** Rolls back the register transaction when full. */
class EventFullError extends Error {}

/** e.g. `ORGANIZER` → `Organizer`. */
export function participationRoleLabel(role: EventParticipationRole): string {
  return role.charAt(0) + role.slice(1).toLowerCase();
}

/**
 * What the public Happening Now page may list: not cancelled, and not a School
 * event narrowed to one department (those are for that department only).
 */
const PUBLIC_EVENT_WHERE = {
  status: { not: EventStatus.Cancelled },
  AND: [eventAudienceWhere(null)],
} satisfies Prisma.EventWhereInput;

/** Poster details and counts only; nothing about any person. */
const PUBLIC_EVENT_SELECT = {
  event_id: true,
  title: true,
  description: true,
  organizer_name: true,
  department: true,
  location: true,
  event_started: true,
  event_ended: true,
  participants: true,
  max_participants: true,
  images: true,
} satisfies Prisma.EventSelect;

export type PublicEventRow = Prisma.EventGetPayload<{
  select: typeof PUBLIC_EVENT_SELECT;
}>;

@Injectable()
export class EventsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.event.findMany({
      orderBy: { event_started: 'desc' },
    });
  }

  /** Newest school record; null when none. */
  async findUserDepartment(userId: string): Promise<string | null> {
    const row = await this.prisma.userSchoolInfo.findFirst({
      where: { user_id: userId },
      select: { department: { select: { name: true } } },
      orderBy: { updatedAt: 'desc' },
    });
    return row?.department.name ?? null;
  }

  /** Unrestricted [role] holders matching any department spelling. */
  async findDepartmentMemberIds(
    role: RoleType,
    departmentAliases: string[],
  ): Promise<string[]> {
    if (departmentAliases.length === 0) return [];
    const accounts = await this.prisma.account.findMany({
      where: {
        is_restricted: false,
        user: {
          role: { type: role },
          user_school_info: {
            some: {
              department: {
                OR: departmentAliases.map((alias) => ({
                  name: { equals: alias, mode: 'insensitive' as const },
                })),
              },
            },
          },
        },
      },
      select: { user_id: true },
      distinct: ['user_id'],
    });
    return accounts.map((account) => account.user_id);
  }

  /** Soonest first, with live counts and joined state. [audience] scopes department-only School events. */
  async findOpenForVolunteers(
    userId: string,
    audience: Prisma.EventWhereInput,
  ) {
    return this.prisma.event.findMany({
      where: {
        status: { in: [EventStatus.Upcoming, EventStatus.Ongoing] },
        event_ended: { gte: new Date() },
        AND: [audience],
      },
      include: {
        _count: { select: { attendances: true } },
        attendances: {
          where: { user_id: userId },
          select: {
            event_attendance_id: true,
            status: true,
            participation_role: true,
            role_approval: true,
          },
        },
      },
      orderBy: { event_started: 'asc' },
    });
  }

  /** Same row shape as the volunteer pool; the per-user slice is empty. */
  async findOpenForBeneficiaries(
    userId: string,
    audience: Prisma.EventWhereInput,
  ) {
    return this.prisma.event.findMany({
      where: {
        status: { in: [EventStatus.Upcoming, EventStatus.Ongoing] },
        event_ended: { gte: new Date() },
        beneficiary_applicable: true,
        AND: [audience],
      },
      include: {
        _count: { select: { attendances: true } },
        attendances: {
          where: { user_id: userId },
          select: {
            event_attendance_id: true,
            status: true,
            participation_role: true,
            role_approval: true,
          },
        },
      },
      orderBy: { event_started: 'asc' },
    });
  }

  /** Same row shape as the volunteer pool; the per-user slice is empty. */
  async findOpenForDonors(userId: string, audience: Prisma.EventWhereInput) {
    return this.prisma.event.findMany({
      where: {
        status: { in: [EventStatus.Upcoming, EventStatus.Ongoing] },
        event_ended: { gte: new Date() },
        OR: [{ funds_donation: true }, { goods_donation: true }],
        AND: [audience],
      },
      include: {
        _count: { select: { attendances: true } },
        attendances: {
          where: { user_id: userId },
          select: {
            event_attendance_id: true,
            status: true,
            participation_role: true,
            role_approval: true,
          },
        },
      },
      orderBy: { event_started: 'asc' },
    });
  }

  /** Completed or past end, latest first; cancelled excluded. */
  async findCompletedForBeneficiaries(
    userId: string,
    audience: Prisma.EventWhereInput,
  ) {
    return this.prisma.event.findMany({
      where: {
        beneficiary_applicable: true,
        status: { not: EventStatus.Cancelled },
        OR: [
          { status: EventStatus.Completed },
          { event_ended: { lt: new Date() } },
        ],
        AND: [audience],
      },
      include: {
        _count: { select: { attendances: true } },
        attendances: {
          where: { user_id: userId },
          select: {
            event_attendance_id: true,
            status: true,
            participation_role: true,
            role_approval: true,
          },
        },
      },
      orderBy: { event_started: 'desc' },
    });
  }

  /** Newest first so the latest filing wins; removed requests excluded. */
  async findBeneficiaryApplications(userId: string, eventIds: number[]) {
    if (eventIds.length === 0) return [];
    return this.prisma.userRequest.findMany({
      where: {
        user_id: userId,
        kind: 'EVENT_JOIN',
        event_id: { in: eventIds },
        status: { in: ['PENDING', 'ACCEPTED', 'REJECTED'] },
      },
      select: { event_id: true, status: true, rejection_reason: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Includes finished events; cancelled excluded. */
  async findRegisteredForVolunteer(userId: string) {
    return this.prisma.event.findMany({
      where: {
        status: { not: EventStatus.Cancelled },
        attendances: { some: { user_id: userId } },
      },
      include: {
        _count: { select: { attendances: true } },
        attendances: {
          where: { user_id: userId },
          select: {
            event_attendance_id: true,
            status: true,
            participation_role: true,
            role_approval: true,
          },
        },
      },
      orderBy: { event_started: 'desc' },
    });
  }

  async findParticipants(eventId: number) {
    return this.prisma.eventAttendance.findMany({
      where: { event_id: eventId },
      select: {
        user_id: true,
        status: true,
        participation_role: true,
        role_approval: true,
        user: { select: { firstname: true, lastname: true } },
      },
      orderBy: { registered_at: 'asc' },
    });
  }

  /**
   * Serializable so racers can't both take the last slot; caller retries on serialization failure.
   * Null when full; idempotent when already registered. Non-REGULAR roles are held PENDING with
   * an EVENT_ROLE request in the same transaction.
   */
  async register(
    eventId: number,
    userId: string,
    role: EventParticipationRole,
  ) {
    return this.prisma
      .$transaction(
        async (tx) => {
          const existing = await tx.eventAttendance.findUnique({
            where: { event_id_user_id: { event_id: eventId, user_id: userId } },
            select: { participation_role: true, role_approval: true },
          });
          const needsApproval = role !== EventParticipationRole.REGULAR;
          const attendance =
            existing ??
            (await tx.eventAttendance.create({
              data: {
                event_id: eventId,
                user_id: userId,
                participation_role: role,
                role_approval: needsApproval
                  ? EventRoleApproval.PENDING
                  : EventRoleApproval.APPROVED,
              },
              select: { participation_role: true, role_approval: true },
            }));

          const participants = await tx.eventAttendance.count({
            where: { event_id: eventId },
          });
          const event = await tx.event.findUniqueOrThrow({
            where: { event_id: eventId },
            select: { max_participants: true, title: true },
          });
          if (!existing && participants > event.max_participants) {
            // Throwing discards the transaction; mapped to null below.
            throw new EventFullError();
          }

          if (!existing && needsApproval) {
            const user = await tx.user.findUniqueOrThrow({
              where: { user_id: userId },
              select: { firstname: true, lastname: true },
            });
            const roleLabel = participationRoleLabel(role);
            await tx.userRequest.create({
              data: {
                kind: UserRequestKind.EVENT_ROLE,
                user_id: userId,
                event_id: eventId,
                participation_role: role,
                summary: `Requests to serve as ${roleLabel} for ${event.title}.`,
                trail: {
                  create: {
                    label: `Registered for the event as ${roleLabel} — pending approval`,
                    actor_name:
                      `${user.firstname} ${user.lastname}`.trim() ||
                      'Volunteer',
                  },
                },
              },
            });
          }

          await tx.event.update({
            where: { event_id: eventId },
            data: { participants },
          });
          return {
            participants,
            max_participants: event.max_participants,
            participation_role: attendance.participation_role,
            role_approval: attendance.role_approval,
            /** False when already registered. */
            created: !existing,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      )
      .catch((error: unknown) => {
        if (error instanceof EventFullError) return null;
        throw error;
      });
  }

  /** Also withdraws a pending role request. */
  async unregister(eventId: number, userId: string) {
    return this.prisma.$transaction(
      async (tx) => {
        const removed = await tx.eventAttendance.deleteMany({
          where: { event_id: eventId, user_id: userId },
        });
        if (removed.count > 0) {
          const pending = await tx.userRequest.findMany({
            where: {
              user_id: userId,
              event_id: eventId,
              kind: UserRequestKind.EVENT_ROLE,
              status: 'PENDING',
            },
            select: {
              user_request_id: true,
              user: { select: { firstname: true, lastname: true } },
            },
          });
          for (const request of pending) {
            await tx.userRequest.update({
              where: { user_request_id: request.user_request_id },
              data: {
                status: 'DELETED',
                trail: {
                  create: {
                    label:
                      'Withdrawn — the volunteer cancelled their registration',
                    actor_name:
                      `${request.user.firstname} ${request.user.lastname}`.trim() ||
                      'Volunteer',
                  },
                },
              },
            });
          }
        }
        const participants = await tx.eventAttendance.count({
          where: { event_id: eventId },
        });
        const event = await tx.event.update({
          where: { event_id: eventId },
          data: { participants },
          select: { max_participants: true },
        });
        return {
          participants,
          max_participants: event.max_participants,
          removed: removed.count > 0,
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  async findById(id: number) {
    return this.prisma.event.findUnique({
      where: { event_id: id },
    });
  }

  /** Running at `now` by the clock, so a status the scheduler hasn't moved yet still counts. */
  async findPublicOngoing(now: Date, take: number): Promise<PublicEventRow[]> {
    return this.prisma.event.findMany({
      where: {
        ...PUBLIC_EVENT_WHERE,
        event_started: { lte: now },
        event_ended: { gt: now },
      },
      select: PUBLIC_EVENT_SELECT,
      orderBy: [{ participants: 'desc' }, { event_started: 'asc' }],
      take,
    });
  }

  async findPublicUpcoming(now: Date, take: number): Promise<PublicEventRow[]> {
    return this.prisma.event.findMany({
      where: { ...PUBLIC_EVENT_WHERE, event_started: { gt: now } },
      select: PUBLIC_EVENT_SELECT,
      orderBy: { event_started: 'asc' },
      take,
    });
  }

  /** An event the public page would list right now (ongoing or upcoming), else null. */
  async findPublicListed(
    id: number,
    now: Date,
  ): Promise<PublicEventRow | null> {
    return this.prisma.event.findFirst({
      where: { ...PUBLIC_EVENT_WHERE, event_id: id, event_ended: { gt: now } },
      select: PUBLIC_EVENT_SELECT,
    });
  }

  /** Counts behind a completed event's read-only record, in one round trip. */
  async findRecordCounts(eventId: number) {
    const [attendance, hours, issued, claimed, funds, goods, evaluations] =
      await this.prisma.$transaction([
        this.prisma.eventAttendance.groupBy({
          by: ['status'],
          where: { event_id: eventId },
          orderBy: { status: 'asc' },
          _count: { _all: true },
        }),
        this.prisma.eventAttendance.aggregate({
          where: { event_id: eventId, status: AttendanceStatus.COMPLETED },
          _sum: { hours_rendered: true },
        }),
        this.prisma.issuedCertificate.count({ where: { event_id: eventId } }),
        this.prisma.issuedCertificate.count({
          where: { event_id: eventId, claimed_at: { not: null } },
        }),
        this.prisma.donation.aggregate({
          where: {
            event_id: eventId,
            status: DonationStatus.CONFIRMED,
            kind: DonationKind.MONEY,
          },
          _count: { _all: true },
          _sum: { amount: true },
        }),
        this.prisma.donation.aggregate({
          where: {
            event_id: eventId,
            status: DonationStatus.CONFIRMED,
            kind: DonationKind.GOODS,
          },
          _count: { _all: true },
          _sum: { goods_quantity: true },
        }),
        this.prisma.evaluationResponse.aggregate({
          where: { event_id: eventId },
          _count: { _all: true },
          _avg: { rating: true },
        }),
      ]);

    const byStatus = new Map(
      attendance.map((row) => [
        row.status,
        typeof row._count === 'object' ? (row._count._all ?? 0) : 0,
      ]),
    );

    return {
      attended: byStatus.get(AttendanceStatus.COMPLETED) ?? 0,
      absent: byStatus.get(AttendanceStatus.ABSENT) ?? 0,
      unresolved: byStatus.get(AttendanceStatus.PENDING) ?? 0,
      hoursRendered: hours._sum.hours_rendered ?? 0,
      certificatesIssued: issued,
      certificatesClaimed: claimed,
      confirmedDonations: funds._count._all + goods._count._all,
      fundsTotal: funds._sum.amount ?? 0,
      goodsItems: goods._sum.goods_quantity ?? 0,
      evaluationsSubmitted: evaluations._count._all,
      averageRating: evaluations._avg.rating,
    };
  }

  async create(data: PersistEventDto) {
    return this.prisma.event.create({
      data: this.toPrismaData(data),
    });
  }

  async update(id: number, data: PersistEventDto) {
    return this.prisma.event.update({
      where: { event_id: id },
      data: this.toPrismaData(data),
    });
  }

  async updateDonations(
    id: number,
    donations: {
      funds_donation: boolean;
      goods_donation: boolean;
      goods_types: string[];
    },
  ) {
    return this.prisma.event.update({
      where: { event_id: id },
      data: donations,
    });
  }

  /**
   * Cancelled rows untouched. Returns counts for the log and the events that just
   * ended, so their attendance can be ruled straight away.
   */
  async advanceStatuses(now: Date) {
    return this.prisma.$transaction(async (tx) => {
      const ending = {
        status: { in: [EventStatus.Upcoming, EventStatus.Ongoing] },
        event_ended: { lte: now },
      };
      const ended = await tx.event.findMany({
        where: ending,
        select: { event_id: true, event_ended: true },
      });
      const completed = await tx.event.updateMany({
        where: {
          ...ending,
          event_id: { in: ended.map((event) => event.event_id) },
        },
        data: { status: EventStatus.Completed },
      });
      const ongoing = await tx.event.updateMany({
        where: {
          status: EventStatus.Upcoming,
          event_started: { lte: now },
          event_ended: { gt: now },
        },
        data: { status: EventStatus.Ongoing },
      });
      return {
        ongoing: ongoing.count,
        completed: completed.count,
        endedEvents: ended.map((event) => ({
          eventId: event.event_id,
          endedAt: event.event_ended,
        })),
      };
    });
  }

  /** Registered volunteers and accepted beneficiaries; donors are not registered participants. */
  async findRegisteredUserIds(
    eventId: number,
  ): Promise<{ volunteers: string[]; beneficiaries: string[] }> {
    const [attendance, requests] = await Promise.all([
      this.prisma.eventAttendance.findMany({
        where: { event_id: eventId },
        select: { user_id: true },
      }),
      this.prisma.userRequest.findMany({
        where: { event_id: eventId, kind: 'EVENT_JOIN', status: 'ACCEPTED' },
        select: { user_id: true },
      }),
    ]);
    const ids = (rows: { user_id: string }[]) => [
      ...new Set(rows.map((row) => row.user_id)),
    ];
    return { volunteers: ids(attendance), beneficiaries: ids(requests) };
  }

  /**
   * The registered participants' sign-in emails, one row per email. Restricted
   * accounts are left out.
   */
  async findRegisteredContacts(
    eventId: number,
  ): Promise<{ email: string; firstname: string }[]> {
    const { volunteers, beneficiaries } =
      await this.findRegisteredUserIds(eventId);
    const userIds = [...new Set([...volunteers, ...beneficiaries])];
    if (userIds.length === 0) return [];

    const accounts = await this.prisma.account.findMany({
      where: { user_id: { in: userIds }, is_restricted: false },
      select: { email: true, user: { select: { firstname: true } } },
      distinct: ['email'],
    });
    return accounts.map((account) => ({
      email: account.email,
      firstname: account.user.firstname,
    }));
  }

  /**
   * Re-opens only while still cancelled, so of two simultaneous re-opens one
   * wins; returns how many rows changed (0 or 1).
   */
  async reopenCancelled(id: number, status: EventStatus): Promise<number> {
    const { count } = await this.prisma.event.updateMany({
      where: { event_id: id, status: EventStatus.Cancelled },
      data: { status },
    });
    return count;
  }

  async updateStatus(id: number, status: EventStatus) {
    return this.prisma.event.update({
      where: { event_id: id },
      data: { status },
    });
  }

  async delete(id: number) {
    return this.prisma.event.delete({
      where: { event_id: id },
    });
  }

  private toPrismaData(data: PersistEventDto): Prisma.EventCreateInput {
    return {
      title: data.title,
      description: data.description,
      event_started: data.event_started,
      event_ended: data.event_ended,
      location: data.location,
      max_participants: data.max_participants,
      organizer_name: data.organizer_name,
      category: data.category,
      department: data.department,
      specified_category: data.specified_category,
      images: data.images,
      status: data.status,
      funds_donation: data.funds_donation,
      goods_donation: data.goods_donation,
      goods_types: data.goods_types,
      beneficiary_applicable: data.beneficiary_applicable,
      max_beneficiaries: data.max_beneficiaries,
      geojson: data.geojson ?? Prisma.DbNull,
      area_sqm: data.area_sqm,
      marker_lat: data.marker_lat,
      marker_lng: data.marker_lng,
    };
  }
}
