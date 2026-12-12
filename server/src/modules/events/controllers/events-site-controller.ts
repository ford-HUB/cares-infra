import {
  Controller,
  Delete,
  Get,
  HttpStatus,
  Patch,
  Post,
  Put,
  Req,
  Res,
  StreamableFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import { ZBody, ZParam, ZSerialize } from 'nest-zod';
import { MOBILE_ROLE_TYPES } from 'src/shared/constants/mobile-role-types';
import { PORTAL_ROLE_TYPES } from 'src/shared/constants/portal-role-types';
import { PermissionKey } from '../../../infastructures/prisma/common/client';
import { ResponseMessage } from 'src/shared/decorators/response-message-decorator';
import { CurrentUser } from 'src/shared/decorators/current-user-decorator';
import {
  RequestContext,
  type RequestContextDto,
} from 'src/shared/decorators/request-context-decorator';
import type { JwtPayload } from 'src/shared/types/jwt-payload';
import { Roles } from 'src/shared/decorators/roles-decorator';
import { RequirePermission } from 'src/shared/decorators/require-permission-decorator';
import type {
  CreateEventDto,
  EventDto,
  EventRecordDto,
  EventRegisteredCountsDto,
  UpdateDonationsDto,
  UpdateEventDto,
} from '../dto/events-site-dto';
import { EventsSiteService } from '../services/events-site-service';
import {
  CreateEventSchema,
  DeleteEventResponseSchema,
  EVENT_MAX_IMAGE_BYTES,
  EVENT_MAX_IMAGE_COUNT,
  EventIdParamSchema,
  EventImageIndexParamSchema,
  EventListResponseSchema,
  EventRecordResponseSchema,
  EventRegisteredCountsResponseSchema,
  EventResponseSchema,
  UpdateDonationsSchema,
  UpdateEventSchema,
} from '../validators/events-site-validator';
import { UTF8_FILE_NAMES } from 'src/shared/constants/uploads';

/** Memory buffered, so the cap applies during read. */
const EVENT_IMAGES_INTERCEPTOR = FilesInterceptor(
  'event_images',
  EVENT_MAX_IMAGE_COUNT,
  { ...UTF8_FILE_NAMES, limits: { fileSize: EVENT_MAX_IMAGE_BYTES } },
);

@Controller('v1/events')
@Roles(...PORTAL_ROLE_TYPES)
export class EventsSiteController {
  constructor(private readonly eventsSiteService: EventsSiteService) {}

  @Get()
  @ResponseMessage('Events')
  @ZSerialize(EventListResponseSchema)
  async listEvents(): Promise<EventDto[]> {
    return this.eventsSiteService.listEvents();
  }

  /** Read-only housekeeping record of a completed event. */
  @Get(':id/record')
  @RequirePermission(PermissionKey.EVENTS_VIEW)
  @ResponseMessage('Event record')
  @ZSerialize(EventRecordResponseSchema)
  async getEventRecord(
    @ZParam('id', EventIdParamSchema) id: number,
  ): Promise<EventRecordDto> {
    return this.eventsSiteService.getEventRecord(id);
  }

  /** Counts for the re-open warning: who would be notified and emailed. */
  @Get(':id/registered')
  @RequirePermission(PermissionKey.EVENTS_VIEW)
  @ResponseMessage('Registered participants')
  @ZSerialize(EventRegisteredCountsResponseSchema)
  async getRegisteredCounts(
    @ZParam('id', EventIdParamSchema) id: number,
  ): Promise<EventRegisteredCountsDto> {
    return this.eventsSiteService.getRegisteredCounts(id);
  }

  /** Private bucket, so streamed here; also used by every mobile role. */
  @Get(':id/images/:index')
  @Roles(...PORTAL_ROLE_TYPES, ...MOBILE_ROLE_TYPES)
  async getEventImage(
    @ZParam('id', EventIdParamSchema) id: number,
    @ZParam('index', EventImageIndexParamSchema) index: number,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile | undefined> {
    const image = await this.eventsSiteService.getEventImage(id, index);

    response.setHeader('ETag', image.etag);
    response.setHeader('Cache-Control', 'private, no-cache');

    if (request.headers['if-none-match'] === image.etag) {
      response.status(HttpStatus.NOT_MODIFIED);
      return undefined;
    }

    return new StreamableFile(image.buffer, {
      type: image.contentType,
      disposition: 'inline',
    });
  }

  @Post()
  @RequirePermission(PermissionKey.EVENTS_CREATE)
  @ResponseMessage('Event created')
  @ZSerialize(EventResponseSchema)
  @UseInterceptors(EVENT_IMAGES_INTERCEPTOR)
  async createEvent(
    @CurrentUser() caller: JwtPayload,
    @ZBody(CreateEventSchema) data: CreateEventDto,
    @RequestContext() context: RequestContextDto,
    @UploadedFiles() files?: Express.Multer.File[],
  ): Promise<EventDto> {
    return this.eventsSiteService.createEvent(caller, data, files, context);
  }

  @Put(':id')
  @RequirePermission(PermissionKey.EVENTS_UPDATE)
  @ResponseMessage('Event updated')
  @ZSerialize(EventResponseSchema)
  @UseInterceptors(EVENT_IMAGES_INTERCEPTOR)
  async updateEvent(
    @CurrentUser() caller: JwtPayload,
    @ZParam('id', EventIdParamSchema) id: number,
    @ZBody(UpdateEventSchema) data: UpdateEventDto,
    @RequestContext() context: RequestContextDto,
    @UploadedFiles() files?: Express.Multer.File[],
  ): Promise<EventDto> {
    return this.eventsSiteService.updateEvent(caller, id, data, files, context);
  }

  @Patch(':id/donations')
  @RequirePermission(PermissionKey.EVENTS_UPDATE)
  @ResponseMessage('Donation options updated')
  @ZSerialize(EventResponseSchema)
  async updateDonations(
    @CurrentUser() caller: JwtPayload,
    @ZParam('id', EventIdParamSchema) id: number,
    @ZBody(UpdateDonationsSchema) data: UpdateDonationsDto,
    @RequestContext() context: RequestContextDto,
  ): Promise<EventDto> {
    return this.eventsSiteService.updateDonations(caller, id, data, context);
  }

  @Patch(':id/cancel')
  @RequirePermission(PermissionKey.EVENTS_UPDATE)
  @ResponseMessage('Event cancelled')
  @ZSerialize(EventResponseSchema)
  async cancelEvent(
    @CurrentUser() caller: JwtPayload,
    @ZParam('id', EventIdParamSchema) id: number,
    @RequestContext() context: RequestContextDto,
  ): Promise<EventDto> {
    return this.eventsSiteService.cancelEvent(caller, id, context);
  }

  /** Registered participants are notified and emailed that it is back on. */
  @Patch(':id/reopen')
  @RequirePermission(PermissionKey.EVENTS_UPDATE)
  @ResponseMessage('Event re-opened')
  @ZSerialize(EventResponseSchema)
  async reopenEvent(
    @CurrentUser() caller: JwtPayload,
    @ZParam('id', EventIdParamSchema) id: number,
    @RequestContext() context: RequestContextDto,
  ): Promise<EventDto> {
    return this.eventsSiteService.reopenEvent(caller, id, context);
  }

  @Delete(':id')
  @RequirePermission(PermissionKey.EVENTS_DELETE)
  @ResponseMessage('Event deleted')
  @ZSerialize(DeleteEventResponseSchema)
  async deleteEvent(
    @CurrentUser() caller: JwtPayload,
    @ZParam('id', EventIdParamSchema) id: number,
    @RequestContext() context: RequestContextDto,
  ) {
    await this.eventsSiteService.deleteEvent(caller, id, context);
    return { deleted: true };
  }
}
