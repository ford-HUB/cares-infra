import {
  Controller,
  Get,
  HttpStatus,
  Req,
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { ZParam, ZSerialize } from 'nest-zod';
import { Public } from 'src/shared/decorators/public-decorator';
import { ResponseMessage } from 'src/shared/decorators/response-message-decorator';
import type { HappeningNowDto } from '../dto/events-public-dto';
import { EventsPublicService } from '../services/events-public-service';
import {
  HappeningNowResponseSchema,
  PUBLIC_FEED_RATE_LIMIT,
  PUBLIC_RATE_LIMIT_WINDOW_MS,
  PUBLIC_THROTTLER,
} from '../validators/events-public-validator';
import { EventIdParamSchema } from '../validators/events-site-validator';

/** Browsers and the CDN may keep a public event image this long. */
const PUBLIC_IMAGE_MAX_AGE_SECONDS = 300;

/**
 * The public site's Happening Now page; read-only, no account needed.
 * Rate limited per client IP (429 over the limit), since anyone can call it.
 */
@Controller('v1/public-events')
@Public()
@UseGuards(ThrottlerGuard)
export class EventsPublicController {
  constructor(private readonly eventsPublicService: EventsPublicService) {}

  @Get('happening-now')
  @Throttle({
    [PUBLIC_THROTTLER]: {
      limit: PUBLIC_FEED_RATE_LIMIT,
      ttl: PUBLIC_RATE_LIMIT_WINDOW_MS,
    },
  })
  @ResponseMessage("Today's events")
  @ZSerialize(HappeningNowResponseSchema)
  async getHappeningNow(): Promise<HappeningNowDto> {
    return this.eventsPublicService.getHappeningNow();
  }

  /** Private bucket, so streamed here; only for events the page lists. */
  @Get(':id/image')
  async getEventImage(
    @ZParam('id', EventIdParamSchema) id: number,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile | undefined> {
    const image = await this.eventsPublicService.getEventImage(
      id,
      request.headers['if-none-match'],
    );

    response.setHeader('ETag', image.etag);
    response.setHeader(
      'Cache-Control',
      `public, max-age=${PUBLIC_IMAGE_MAX_AGE_SECONDS}`,
    );

    if (image.notModified) {
      response.status(HttpStatus.NOT_MODIFIED);
      return undefined;
    }

    return new StreamableFile(image.buffer, {
      type: image.contentType,
      disposition: 'inline',
    });
  }
}
