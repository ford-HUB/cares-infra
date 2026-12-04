import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { RequestContextDto } from '../../../shared/decorators/request-context-decorator';
import type { JwtPayload } from '../../../shared/types/jwt-payload';
import { AuditLogRecorder } from '../../audit-logs/services/audit-log-recorder';
import type {
  CreateEventOrganizerDto,
  EventOrganizerDto,
} from '../dto/event-organizers-site-dto';
import { EventOrganizersRepository } from '../repositories/event-organizers-repository';

const NOT_FOUND_MESSAGE = 'This organizer is no longer in the list';

@Injectable()
export class EventOrganizersSiteService {
  constructor(
    private readonly repository: EventOrganizersRepository,
    private readonly auditLogRecorder: AuditLogRecorder,
  ) {}

  async list(): Promise<EventOrganizerDto[]> {
    return this.repository.findTree();
  }

  async create(
    caller: JwtPayload,
    data: CreateEventOrganizerDto,
    context: RequestContextDto = {},
  ): Promise<EventOrganizerDto> {
    const parentId = data.parent_id ?? null;
    let parentName: string | null = null;

    if (parentId) {
      const parent = await this.repository.findById(parentId);
      if (!parent) throw new NotFoundException(NOT_FOUND_MESSAGE);
      // Two levels only: a sub item can't hold its own list.
      if (parent.parent_id) {
        throw new BadRequestException(
          'Sub items cannot have their own sub list',
        );
      }
      parentName = parent.name;
    }

    if (await this.repository.findSibling(data.name, parentId)) {
      throw new ConflictException(
        parentName
          ? `"${data.name}" is already listed under ${parentName}`
          : `"${data.name}" is already in the organizer list`,
      );
    }

    const created = await this.repository.create(data.name, parentId);
    const label = parentName ? `${parentName} - ${created.name}` : created.name;

    await this.auditLogRecorder.record({
      action: 'event-organizer.created',
      description: `Added "${label}" to the event organizer list`,
      category: 'EVENT',
      actor: caller,
      targetType: 'event-organizer',
      targetLabel: label,
      targetId: created.organizer_id,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });

    return created;
  }

  async remove(
    caller: JwtPayload,
    organizerId: string,
    context: RequestContextDto = {},
  ): Promise<void> {
    const existing = await this.repository.findById(organizerId);
    if (!existing) throw new NotFoundException(NOT_FOUND_MESSAGE);

    await this.repository.delete(organizerId);

    await this.auditLogRecorder.record({
      action: 'event-organizer.deleted',
      description: `Removed "${existing.name}" from the event organizer list`,
      category: 'EVENT',
      actor: caller,
      targetType: 'event-organizer',
      targetLabel: existing.name,
      targetId: existing.organizer_id,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });
  }
}
