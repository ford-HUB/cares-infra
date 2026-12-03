import { Controller, Delete, Get, Post } from '@nestjs/common';
import { ZBody, ZParam, ZSerialize } from 'nest-zod';
import { PermissionKey } from '../../../infastructures/prisma/common/client';
import { PORTAL_ROLE_TYPES } from 'src/shared/constants/portal-role-types';
import { CurrentUser } from 'src/shared/decorators/current-user-decorator';
import {
  RequestContext,
  type RequestContextDto,
} from 'src/shared/decorators/request-context-decorator';
import { RequirePermission } from 'src/shared/decorators/require-permission-decorator';
import { ResponseMessage } from 'src/shared/decorators/response-message-decorator';
import { Roles } from 'src/shared/decorators/roles-decorator';
import type { JwtPayload } from 'src/shared/types/jwt-payload';
import type {
  CreateEventOrganizerDto,
  EventOrganizerDto,
} from '../dto/event-organizers-site-dto';
import { EventOrganizersSiteService } from '../services/event-organizers-site-service';
import {
  CreateEventOrganizerSchema,
  DeleteEventOrganizerResponseSchema,
  EventOrganizerIdParamSchema,
  EventOrganizerListResponseSchema,
  EventOrganizerResponseSchema,
} from '../validators/event-organizers-site-validator';

@Controller('v1/event-organizers')
@Roles(...PORTAL_ROLE_TYPES)
export class EventOrganizersSiteController {
  constructor(private readonly service: EventOrganizersSiteService) {}

  @Get()
  @RequirePermission(PermissionKey.EVENTS_VIEW)
  @ResponseMessage('Event organizers')
  @ZSerialize(EventOrganizerListResponseSchema)
  async list(): Promise<EventOrganizerDto[]> {
    return this.service.list();
  }

  @Post()
  @RequirePermission(PermissionKey.EVENTS_CREATE)
  @ResponseMessage('Organizer added')
  @ZSerialize(EventOrganizerResponseSchema)
  async create(
    @CurrentUser() caller: JwtPayload,
    @ZBody(CreateEventOrganizerSchema) data: CreateEventOrganizerDto,
    @RequestContext() context: RequestContextDto,
  ): Promise<EventOrganizerDto> {
    return this.service.create(caller, data, context);
  }

  @Delete(':id')
  @RequirePermission(PermissionKey.EVENTS_CREATE)
  @ResponseMessage('Organizer removed')
  @ZSerialize(DeleteEventOrganizerResponseSchema)
  async remove(
    @CurrentUser() caller: JwtPayload,
    @ZParam('id', EventOrganizerIdParamSchema) id: string,
    @RequestContext() context: RequestContextDto,
  ) {
    await this.service.remove(caller, id, context);
    return { deleted: true };
  }
}
