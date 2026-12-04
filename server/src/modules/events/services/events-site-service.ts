import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import {
  EventStatus,
  NotificationCategory,
  NotificationTone,
  RoleType,
} from '../../../infastructures/prisma/common/client';
import {
  departmentAliases,
  isDepartmentScoped,
} from '../../../shared/utils/event-audience';
import {
  resolveImageMimeType,
  sniffImageMimeType,
} from '../../../shared/utils/image-mime';
import { S3Service } from '../../../infastructures/s3/s3-service';
import type { RequestContextDto } from '../../../shared/decorators/request-context-decorator';
import type { JwtPayload } from '../../../shared/types/jwt-payload';
import type { AuditLogChangeDto } from '../../audit-logs/dto/audit-logs-site-dto';
import { AuditLogRecorder } from '../../audit-logs/services/audit-log-recorder';
import {
  CreateEventDto,
  EventDto,
  EventRecordDto,
  EventRegisteredCountsDto,
  PersistEventDto,
  UpdateDonationsDto,
  UpdateEventDto,
} from '../dto/events-site-dto';
import { EmailScheduler } from '../../../schedulers/jobs/email-scheduler';
import { NotificationScheduler } from '../../../schedulers/jobs/notification-scheduler';
import { EventsRepository } from '../repositories/events-repository';
import {
  closedAt,
  housekeepingAt,
  isCompletedEvent,
  isInHousekeeping,
} from './event-lifecycle';
import {
  EVENT_ALLOWED_IMAGE_MIMES,
  EVENT_MAX_IMAGE_BYTES,
  EVENT_MAX_IMAGE_COUNT,
} from '../validators/events-site-validator';

type StoredEvent = NonNullable<
  Awaited<ReturnType<EventsRepository['findById']>>
>;

@Injectable()
export class EventsSiteService {
  constructor(
    private readonly eventsRepository: EventsRepository,
    private readonly s3Service: S3Service,
    private readonly auditLogRecorder: AuditLogRecorder,
    private readonly notificationScheduler: NotificationScheduler,
    private readonly emailScheduler: EmailScheduler,
  ) {}

  async listEvents(): Promise<EventDto[]> {
    const events = await this.eventsRepository.findAll();
    return events.map((event) => this.mapToDto(event));
  }

  /** Housekeeping record shown once an event is completed and locked. */
  async getEventRecord(id: number): Promise<EventRecordDto> {
    const event = await this.eventsRepository.findById(id);
    if (!event) {
      throw new NotFoundException('Event not found');
    }
    const counts = await this.eventsRepository.findRecordCounts(id);
    const rating = counts.averageRating;

    return {
      event_id: event.event_id,
      status: event.status,
      locked: isCompletedEvent(event) || isInHousekeeping(event),
      completed_at: event.event_ended.toISOString(),
      closed_at: closedAt(event)?.toISOString() ?? null,
      housekeeping_at: housekeepingAt(event)?.toISOString() ?? null,
      last_updated_at: event.updatedAt.toISOString(),
      attendance: {
        registered: counts.attended + counts.absent + counts.unresolved,
        attended: counts.attended,
        absent: counts.absent,
        unresolved: counts.unresolved,
        hours_rendered: Math.round(counts.hoursRendered * 10) / 10,
      },
      certificates: {
        issued: counts.certificatesIssued,
        claimed: counts.certificatesClaimed,
      },
      donations: {
        confirmed: counts.confirmedDonations,
        funds_total: counts.fundsTotal,
        goods_items: counts.goodsItems,
      },
      evaluations: {
        submitted: counts.evaluationsSubmitted,
        average_rating: rating == null ? null : Math.round(rating * 10) / 10,
      },
    };
  }

  /** Private bucket can't feed `<img src>`; content-hash ETag + `no-cache` allows revalidation. */
  async getEventImage(
    id: number,
    index: number,
  ): Promise<{ buffer: Buffer; contentType: string; etag: string }> {
    const event = await this.eventsRepository.findById(id);
    if (!event) {
      throw new NotFoundException('Event not found');
    }

    const storedUrl = event.images[index];
    if (!storedUrl) {
      throw new NotFoundException('Event image not found');
    }

    const asset = await this.s3Service.getObject(storedUrl);

    return {
      ...asset,
      etag: `"${createHash('sha1').update(asset.buffer).digest('hex')}"`,
    };
  }

  async createEvent(
    caller: JwtPayload,
    data: CreateEventDto,
    files?: Express.Multer.File[],
    context: RequestContextDto = {},
  ): Promise<EventDto> {
    assertStartNotBeforeToday(new Date(data.event_started));

    const uploaded = await this.uploadImages(files);
    const images = [...data.event_images_existing, ...uploaded].slice(
      0,
      EVENT_MAX_IMAGE_COUNT,
    );

    const created = await this.eventsRepository.create(
      this.toPersistDto(data, images),
    );

    await this.auditLogRecorder.record({
      action: 'event.created',
      description: `Created the event "${created.title}"`,
      category: 'EVENT',
      actor: caller,
      targetType: 'event',
      targetLabel: created.title,
      targetId: String(created.event_id),
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      metadata: {
        starts_at: created.event_started.toISOString(),
        location: created.location,
      },
    });

    // The start-time reminder comes later from the scheduler sweep.
    await this.notificationScheduler.publish({
      title: `${created.title} was published`,
      description: `Starts ${formatEventStart(created.event_started)}${
        created.department ? ` · ${created.department}` : ''
      }. Volunteer registration is open.`,
      category: NotificationCategory.EVENT,
      tone: NotificationTone.INFO,
      href: '/admin/event-list',
      roles: [RoleType.DIRECTOR, RoleType.COORDINATOR],
      dedupeKey: `event-published:${created.event_id}`,
    });

    await this.announceNewEvent(created);

    return this.mapToDto(created);
  }

  async updateEvent(
    caller: JwtPayload,
    id: number,
    data: UpdateEventDto,
    files?: Express.Multer.File[],
    context: RequestContextDto = {},
  ): Promise<EventDto> {
    const existing = await this.eventsRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('Event not found');
    }
    assertEditable(existing);
    // An ongoing event keeps its past start; only a moved start is checked.
    const nextStart = new Date(data.event_started);
    if (nextStart.getTime() !== existing.event_started.getTime()) {
      assertStartNotBeforeToday(nextStart);
    }

    const uploaded = await this.uploadImages(files);
    const images = [...data.event_images_existing, ...uploaded].slice(
      0,
      EVENT_MAX_IMAGE_COUNT,
    );

    const persisted = this.toPersistDto(data, images);
    const changes = diffEvent(existing, persisted);
    const updated = await this.eventsRepository.update(id, persisted);
    await this.notifyScheduleChange(updated, changes);

    await this.auditLogRecorder.record({
      action: 'event.updated',
      description: changes.length
        ? `Updated the event "${updated.title}" (${changes.length} field${changes.length === 1 ? '' : 's'})`
        : `Saved the event "${updated.title}" with no changes`,
      category: 'EVENT',
      actor: caller,
      targetType: 'event',
      targetLabel: updated.title,
      targetId: String(updated.event_id),
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      changes,
    });

    return this.mapToDto(updated);
  }

  async updateDonations(
    caller: JwtPayload,
    id: number,
    options: UpdateDonationsDto,
    context: RequestContextDto = {},
  ): Promise<EventDto> {
    const existing = await this.eventsRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('Event not found');
    }
    assertEditable(existing);

    const updated = await this.eventsRepository.updateDonations(id, {
      funds_donation: options.funds,
      goods_donation: options.goods,
      goods_types: options.goods ? options.goodsTypes : [],
    });

    const opened =
      (!existing.funds_donation && updated.funds_donation) ||
      (!existing.goods_donation && updated.goods_donation);
    const donors =
      opened && isOpenEvent(updated)
        ? await this.audience(updated, RoleType.DONOR)
        : null;
    if (donors) {
      await this.notificationScheduler.publish({
        title: `${updated.title} now accepts donations`,
        description: `${donationKinds(updated)} can now be given toward this event. Starts ${formatEventStart(updated.event_started)}.`,
        category: NotificationCategory.DONATION,
        tone: NotificationTone.INFO,
        href: `/events/${updated.event_id}`,
        ...donors,
        audienceRole: RoleType.DONOR,
        dedupeKey: `event-donations-open:${updated.event_id}:${updated.funds_donation}:${updated.goods_donation}`,
      });
    }

    await this.auditLogRecorder.record({
      action: 'event.donations.updated',
      description: `Updated the donation options for "${updated.title}"`,
      category: 'EVENT',
      actor: caller,
      targetType: 'event',
      targetLabel: updated.title,
      targetId: String(updated.event_id),
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      changes: [
        {
          field: 'funds_donation',
          before: String(existing.funds_donation),
          after: String(updated.funds_donation),
        },
        {
          field: 'goods_donation',
          before: String(existing.goods_donation),
          after: String(updated.goods_donation),
        },
        {
          field: 'goods_types',
          before: existing.goods_types.join(', ') || 'none',
          after: updated.goods_types.join(', ') || 'none',
        },
      ].filter((change) => change.before !== change.after),
    });

    return this.mapToDto(updated);
  }

  async cancelEvent(
    caller: JwtPayload,
    id: number,
    context: RequestContextDto = {},
  ): Promise<EventDto> {
    const existing = await this.eventsRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('Event not found');
    }
    if (existing.status === EventStatus.Cancelled) {
      throw new BadRequestException('Event is already cancelled');
    }
    if (isCompletedEvent(existing)) {
      throw new BadRequestException(
        'This event is already completed and can no longer be cancelled',
      );
    }

    const updated = await this.eventsRepository.updateStatus(
      id,
      EventStatus.Cancelled,
    );
    // Per cancellation: after a re-open the event can be cancelled again.
    const cancelledKey = `event-cancelled:${id}:${updated.updatedAt.getTime()}`;

    await this.notificationScheduler.publishToEventParticipants(id, {
      volunteers: {
        title: `${updated.title} was cancelled`,
        description: `The event on ${formatEventStart(updated.event_started)} will not go ahead. Your registration is closed and no ranking points are affected.`,
        category: NotificationCategory.EVENT,
        tone: NotificationTone.ATTENTION,
        href: `/events/${id}`,
        dedupeKey: cancelledKey,
      },
      beneficiaries: {
        title: `${updated.title} was cancelled`,
        description: `The event on ${formatEventStart(updated.event_started)} will not go ahead. You can apply to another event from the Events tab.`,
        category: NotificationCategory.EVENT,
        tone: NotificationTone.ATTENTION,
        href: `/events/${id}`,
        dedupeKey: cancelledKey,
      },
      donors: {
        title: `${updated.title} was cancelled`,
        description:
          'The campaign you gave to will not go ahead. The CARES team will reach out about your donation.',
        category: NotificationCategory.DONATION,
        tone: NotificationTone.ATTENTION,
        href: `/events/${id}`,
        dedupeKey: cancelledKey,
      },
    });

    await this.auditLogRecorder.record({
      action: 'event.cancelled',
      description: `Cancelled the event "${updated.title}"`,
      category: 'EVENT',
      // Registered volunteers lose the event, so NOTICE.
      severity: 'NOTICE',
      actor: caller,
      targetType: 'event',
      targetLabel: updated.title,
      targetId: String(updated.event_id),
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      changes: [
        {
          field: 'status',
          before: existing.status,
          after: updated.status,
        },
      ],
      metadata: { participants: String(updated.participants) },
    });

    return this.mapToDto(updated);
  }

  /** Shown in the re-open warning; the same people `reopenEvent` notifies. */
  async getRegisteredCounts(id: number): Promise<EventRegisteredCountsDto> {
    const event = await this.eventsRepository.findById(id);
    if (!event) {
      throw new NotFoundException('Event not found');
    }
    const { volunteers, beneficiaries } =
      await this.eventsRepository.findRegisteredUserIds(id);
    return {
      volunteers: volunteers.length,
      beneficiaries: beneficiaries.length,
    };
  }

  /**
   * Puts a cancelled event back on the calendar. Registered participants get a
   * notice and an email with the schedule; registrations were never removed.
   */
  async reopenEvent(
    caller: JwtPayload,
    id: number,
    context: RequestContextDto = {},
  ): Promise<EventDto> {
    const existing = await this.eventsRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('Event not found');
    }
    if (existing.status !== EventStatus.Cancelled) {
      throw new BadRequestException('Only a cancelled event can be re-opened');
    }
    if (isInHousekeeping(existing)) {
      throw new BadRequestException(
        'This event has moved to housekeeping and can no longer be re-opened',
      );
    }
    if (existing.event_ended.getTime() <= Date.now()) {
      throw new BadRequestException(
        'This event has already ended, so it cannot be re-opened',
      );
    }

    // Conditional write: a second operator re-opening at the same moment gets
    // refused here instead of emailing everyone twice.
    const reopened = await this.eventsRepository.reopenCancelled(
      id,
      this.deriveStatus(existing.event_started, existing.event_ended),
    );
    const updated =
      reopened === 1 ? await this.eventsRepository.findById(id) : null;
    if (!updated) {
      throw new BadRequestException('This event was already re-opened');
    }

    const when = `${formatEventStart(updated.event_started)} at ${updated.location}`;
    const reopenedKey = `event-reopened:${id}:${updated.updatedAt.getTime()}`;
    await this.notificationScheduler.publishToEventParticipants(id, {
      volunteers: {
        title: `${updated.title} is back on`,
        description: `The event is open again: ${when}. Your registration still stands, so we hope to see you there.`,
        category: NotificationCategory.EVENT,
        tone: NotificationTone.ATTENTION,
        href: `/events/${id}`,
        dedupeKey: reopenedKey,
      },
      beneficiaries: {
        title: `${updated.title} is back on`,
        description: `The event is open again: ${when}. Your place is still reserved.`,
        category: NotificationCategory.EVENT,
        tone: NotificationTone.ATTENTION,
        href: `/events/${id}`,
        dedupeKey: reopenedKey,
      },
      donors: {
        title: `${updated.title} is back on`,
        description: `The campaign you gave to is open again: ${when}.`,
        category: NotificationCategory.DONATION,
        tone: NotificationTone.ATTENTION,
        href: `/events/${id}`,
        dedupeKey: reopenedKey,
      },
    });
    const emailed = await this.emailReopened(updated);

    await this.auditLogRecorder.record({
      action: 'event.reopened',
      description: `Re-opened the event "${updated.title}"`,
      category: 'EVENT',
      // Registered participants are told the event is back on.
      severity: 'NOTICE',
      actor: caller,
      targetType: 'event',
      targetLabel: updated.title,
      targetId: String(updated.event_id),
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      changes: [
        {
          field: 'status',
          before: existing.status,
          after: updated.status,
        },
      ],
      metadata: { emailed: String(emailed) },
    });

    return this.mapToDto(updated);
  }

  /** One queued email per registered participant; returns how many were queued. */
  private async emailReopened(event: StoredEvent): Promise<number> {
    const contacts = await this.eventsRepository.findRegisteredContacts(
      event.event_id,
    );
    for (const contact of contacts) {
      await this.emailScheduler.enqueue({
        to: contact.email,
        subject: `Good news: ${event.title} is back on`,
        template: 'event-reopened.html',
        data: {
          username: contact.firstname || contact.email,
          title: event.title,
          starts: formatEventDateTime(event.event_started),
          ends: formatEventDateTime(event.event_ended),
          location: event.location,
          organizer: event.organizer_name,
        },
      });
    }
    return contacts.length;
  }

  async deleteEvent(
    caller: JwtPayload,
    id: number,
    context: RequestContextDto = {},
  ): Promise<void> {
    const existing = await this.eventsRepository.findById(id);
    if (!existing) {
      throw new NotFoundException('Event not found');
    }

    // Read participants before the cascade; finished events need no notice.
    if (isOpenEvent(existing)) {
      const notice = {
        title: `${existing.title} was removed`,
        description: `The event on ${formatEventStart(existing.event_started)} is no longer on the calendar.`,
        category: NotificationCategory.EVENT,
        tone: NotificationTone.ATTENTION,
        dedupeKey: `event-deleted:${id}`,
      };
      await this.notificationScheduler.publishToEventParticipants(id, {
        volunteers: notice,
        beneficiaries: notice,
        donors: { ...notice, category: NotificationCategory.DONATION },
      });
    }

    await this.eventsRepository.delete(id);

    await this.auditLogRecorder.record({
      action: 'event.deleted',
      description: `Deleted the event "${existing.title}"`,
      category: 'EVENT',
      // The only remaining record of the event.
      severity: 'WARNING',
      actor: caller,
      targetType: 'event',
      targetLabel: existing.title,
      targetId: String(existing.event_id),
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      metadata: {
        starts_at: existing.event_started.toISOString(),
        participants: String(existing.participants),
      },
    });
  }

  /** Notifies every app side the event serves. */
  private async announceNewEvent(event: StoredEvent): Promise<void> {
    if (!isOpenEvent(event)) return;
    const when = `Starts ${formatEventStart(event.event_started)} · ${event.location}`;

    const volunteers = await this.audience(event, RoleType.VOLUNTEER);
    if (volunteers) {
      await this.notificationScheduler.publish({
        title: `New event: ${event.title}`,
        description: `${when}. Registration is open.`,
        category: NotificationCategory.EVENT,
        tone: NotificationTone.INFO,
        href: `/events/${event.event_id}`,
        ...volunteers,
        audienceRole: RoleType.VOLUNTEER,
        dedupeKey: `event-new:${event.event_id}`,
      });
    }
    const beneficiaries = event.beneficiary_applicable
      ? await this.audience(event, RoleType.BENEFICIARY)
      : null;
    if (beneficiaries) {
      await this.notificationScheduler.publish({
        title: `New event open to beneficiaries: ${event.title}`,
        description: `${when}. Apply from the Events tab to reserve a place.`,
        category: NotificationCategory.EVENT,
        tone: NotificationTone.INFO,
        href: `/events/${event.event_id}`,
        ...beneficiaries,
        audienceRole: RoleType.BENEFICIARY,
        dedupeKey: `event-new:${event.event_id}`,
      });
    }
    const donors =
      event.funds_donation || event.goods_donation
        ? await this.audience(event, RoleType.DONOR)
        : null;
    if (donors) {
      await this.notificationScheduler.publish({
        title: `New campaign: ${event.title}`,
        description: `${donationKinds(event)} can be given toward this event. ${when}.`,
        category: NotificationCategory.DONATION,
        tone: NotificationTone.INFO,
        href: `/events/${event.event_id}`,
        ...donors,
        audienceRole: RoleType.DONOR,
        dedupeKey: `event-new:${event.event_id}`,
      });
    }
  }

  /** Department-scoped School events reach only that department; null when nobody to tell. */
  private async audience(
    event: StoredEvent,
    role: RoleType,
  ): Promise<{ roles: RoleType[] } | { userIds: string[] } | null> {
    if (!isDepartmentScoped(event)) return { roles: [role] };
    const userIds = await this.eventsRepository.findDepartmentMemberIds(
      role,
      departmentAliases(event.department),
    );
    return userIds.length > 0 ? { userIds } : null;
  }

  /** Only time and place changes notify. */
  private async notifyScheduleChange(
    event: StoredEvent,
    changes: AuditLogChangeDto[],
  ): Promise<void> {
    const moved = changes.filter((change) => SCHEDULE_FIELDS.has(change.field));
    if (moved.length === 0 || !isOpenEvent(event)) return;

    const what = moved
      .map((change) => SCHEDULE_FIELDS.get(change.field))
      .join(' and ');
    const notice = {
      title: `${event.title}: ${what} changed`,
      description: `Now ${formatEventStart(event.event_started)} at ${event.location}. Check the event details before you go.`,
      category: NotificationCategory.EVENT,
      tone: NotificationTone.ATTENTION,
      href: `/events/${event.event_id}`,
      // Unique per edit so later moves aren't deduped.
      dedupeKey: `event-moved:${event.event_id}:${Date.now()}`,
    };
    await this.notificationScheduler.publishToEventParticipants(
      event.event_id,
      {
        volunteers: notice,
        beneficiaries: notice,
        donors: { ...notice, category: NotificationCategory.DONATION },
      },
    );
  }

  private toPersistDto(
    data: CreateEventDto,
    images: string[],
  ): PersistEventDto {
    const start = new Date(data.event_started);
    const end = new Date(data.event_ended);

    return {
      title: data.title,
      description: data.description,
      event_started: start,
      event_ended: end,
      location: data.location,
      max_participants: data.max_participants,
      organizer_name: data.organizer_name,
      category: data.category,
      department: data.department?.trim() ? data.department.trim() : null,
      specified_category: data.specified_category?.trim()
        ? data.specified_category.trim()
        : null,
      images,
      status: this.deriveStatus(start, end),
      funds_donation: data.funds_donation,
      goods_donation: data.goods_donation,
      goods_types: data.goods_donation ? data.goods_types : [],
      beneficiary_applicable: data.beneficiary_applicable,
      max_beneficiaries: data.beneficiary_applicable
        ? (data.max_beneficiaries ?? null)
        : null,
      geojson: data.geojson,
      area_sqm: data.area_sqm ?? null,
      marker_lat: data.marker_lat ?? null,
      marker_lng: data.marker_lng ?? null,
    };
  }

  private deriveStatus(start: Date, end: Date): EventStatus {
    const now = Date.now();
    if (now < start.getTime()) return EventStatus.Upcoming;
    if (now > end.getTime()) return EventStatus.Completed;
    return EventStatus.Ongoing;
  }

  private async uploadImages(files?: Express.Multer.File[]): Promise<string[]> {
    if (!files?.length) return [];

    const urls: string[] = [];
    for (const file of files) {
      if (!file.buffer?.length) {
        throw new BadRequestException('One of the event images is empty');
      }
      if (file.size > EVENT_MAX_IMAGE_BYTES) {
        throw new BadRequestException(
          'Each event image must be 3 MB or smaller',
        );
      }

      // The declared type is only a claim; the bytes decide.
      const declared = resolveImageMimeType(file.mimetype, file.originalname);
      const mime = sniffImageMimeType(file.buffer);
      if (
        !mime ||
        !(EVENT_ALLOWED_IMAGE_MIMES as readonly string[]).includes(declared)
      ) {
        throw new BadRequestException(
          'Only JPG, PNG, or WebP images are allowed',
        );
      }

      const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
      const key = `events/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;
      urls.push(await this.s3Service.uploadToS3(key, file.buffer, mime));
    }

    return urls;
  }

  private mapToDto(event: StoredEvent): EventDto {
    return {
      event_id: event.event_id,
      title: event.title,
      description: event.description,
      event_started: event.event_started.toISOString(),
      event_ended: event.event_ended.toISOString(),
      location: event.location,
      max_participants: event.max_participants,
      participants: event.participants,
      organizer_name: event.organizer_name,
      category: event.category,
      department: event.department ?? undefined,
      specified_category: event.specified_category ?? undefined,
      event_image: event.images[0],
      event_images: event.images,
      status: event.status,
      funds_donation: event.funds_donation,
      goods_donation: event.goods_donation,
      goods_types: event.goods_types,
      beneficiary_applicable: event.beneficiary_applicable,
      max_beneficiaries: event.max_beneficiaries ?? undefined,
      geojson: event.geojson ?? null,
      area_sqm: event.area_sqm ?? null,
      marker_lat: event.marker_lat ?? null,
      marker_lng: event.marker_lng ?? null,
      closed_at: closedAt(event)?.toISOString() ?? null,
      housekeeping_at: housekeepingAt(event)?.toISOString() ?? null,
    };
  }
}

/** Only operator-edited fields; images and geometry would add noise. */
function diffEvent(
  previous: StoredEvent,
  next: PersistEventDto,
): AuditLogChangeDto[] {
  // Explicit pairs: indexing the Prisma row and DTO by a shared key widens to a useless union.
  const pairs: [string, EventFieldValue, EventFieldValue][] = [
    ['title', previous.title, next.title],
    ['description', previous.description, next.description],
    ['location', previous.location, next.location],
    ['max_participants', previous.max_participants, next.max_participants],
    ['organizer_name', previous.organizer_name, next.organizer_name],
    ['category', previous.category, next.category],
    ['department', previous.department, next.department],
    [
      'specified_category',
      previous.specified_category,
      next.specified_category,
    ],
    ['status', previous.status, next.status],
    ['event_started', previous.event_started, next.event_started],
    ['event_ended', previous.event_ended, next.event_ended],
    [
      'beneficiary_applicable',
      previous.beneficiary_applicable,
      next.beneficiary_applicable,
    ],
    ['max_beneficiaries', previous.max_beneficiaries, next.max_beneficiaries],
  ];

  return pairs.flatMap(([field, previousValue, nextValue]) => {
    const before = formatEventValue(previousValue);
    const after = formatEventValue(nextValue);

    return before === after ? [] : [{ field, before, after }];
  });
}

/** Stored as text in the trail. */
type EventFieldValue = string | number | boolean | Date | null;

function formatEventValue(value: EventFieldValue | undefined): string {
  if (value === null || value === undefined) return 'none';
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

/** Field → how the notice names it. */
const SCHEDULE_FIELDS = new Map<string, string>([
  ['event_started', 'start time'],
  ['event_ended', 'end time'],
  ['location', 'venue'],
]);

/** Upcoming or ongoing. */
function isOpenEvent(event: {
  status: EventStatus;
  event_ended: Date;
}): boolean {
  return (
    (event.status === EventStatus.Upcoming ||
      event.status === EventStatus.Ongoing) &&
    event.event_ended.getTime() >= Date.now()
  );
}

function donationKinds(event: {
  funds_donation: boolean;
  goods_donation: boolean;
}): string {
  if (event.funds_donation && event.goods_donation) return 'Funds and goods';
  return event.funds_donation ? 'Funds' : 'Goods';
}

/** Calendar day (`YYYY-MM-DD`) in the event time zone, so "today" matches the organizer's clock, not the host's. */
function eventCalendarDay(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: process.env.TZ || 'Asia/Manila',
  }).format(date);
}

/** Housekeeping is checked first so a closed event gets the right reason. */
function assertEditable(event: {
  status: EventStatus;
  event_ended: Date;
  updatedAt: Date;
}): void {
  if (isInHousekeeping(event)) {
    throw new BadRequestException(
      'This event has moved to housekeeping and can no longer be edited',
    );
  }
  // Saving would re-derive the status from the dates and quietly re-open it.
  if (event.status === EventStatus.Cancelled) {
    throw new BadRequestException(
      'This event is cancelled. Re-open it before making changes',
    );
  }
  if (isCompletedEvent(event)) {
    throw new BadRequestException(
      'This event is already completed and can no longer be edited',
    );
  }
}

function assertStartNotBeforeToday(start: Date): void {
  if (eventCalendarDay(start) < eventCalendarDay(new Date())) {
    throw new BadRequestException(
      'The event cannot start on a day that has already passed',
    );
  }
}

/** Full date for emails, e.g. "Saturday, December 12, 2026, 8:00 AM". */
function formatEventDateTime(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: process.env.TZ || 'Asia/Manila',
  }).format(date);
}

function formatEventStart(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: process.env.TZ || 'Asia/Manila',
  }).format(date);
}
