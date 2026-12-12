import { Injectable, NotFoundException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { S3Service } from '../../../infastructures/s3/s3-service';
import type { HappeningNowDto, PublicEventDto } from '../dto/events-public-dto';
import {
  EventsRepository,
  type PublicEventRow,
} from '../repositories/events-repository';
import {
  PUBLIC_EVENT_SUMMARY_MAX_LENGTH,
  PUBLIC_ONGOING_EVENT_LIMIT,
  PUBLIC_UPCOMING_EVENT_LIMIT,
} from '../validators/events-public-validator';

/** The public site's Happening Now page: no account, poster details only. */
@Injectable()
export class EventsPublicService {
  constructor(
    private readonly eventsRepository: EventsRepository,
    private readonly s3Service: S3Service,
  ) {}

  async getHappeningNow(now = new Date()): Promise<HappeningNowDto> {
    const [ongoing, upcoming] = await Promise.all([
      this.eventsRepository.findPublicOngoing(now, PUBLIC_ONGOING_EVENT_LIMIT),
      this.eventsRepository.findPublicUpcoming(
        now,
        PUBLIC_UPCOMING_EVENT_LIMIT,
      ),
    ]);
    return {
      ongoing: ongoing.map(toPublicEvent),
      upcoming: upcoming.map(toPublicEvent),
    };
  }

  /**
   * Only for an event the page lists, so the route can't read other events' files.
   * The ETag comes from the stored key (a new upload gets a new key), so a
   * browser revalidating an unchanged photo gets a 304 without a storage read.
   */
  async getEventImage(
    id: number,
    ifNoneMatch: string | undefined,
    now = new Date(),
  ): Promise<PublicEventImage> {
    const event = await this.eventsRepository.findPublicListed(id, now);
    const storedUrl = event?.images[0];
    if (!storedUrl) {
      throw new NotFoundException('Event image not found');
    }
    const etag = `"${createHash('sha1').update(storedUrl).digest('hex')}"`;
    if (etagMatches(ifNoneMatch, etag)) {
      return { etag, notModified: true };
    }
    const asset = await this.s3Service.getObject(storedUrl);
    return { ...asset, etag, notModified: false };
  }
}

export type PublicEventImage =
  | { etag: string; notModified: true }
  | { etag: string; notModified: false; buffer: Buffer; contentType: string };

/** If-None-Match may list several tags, weak (W/) or not, or be `*`. */
function etagMatches(header: string | undefined, etag: string): boolean {
  if (!header) return false;
  return header
    .split(',')
    .map((tag) => tag.trim().replace(/^W\//, ''))
    .some((tag) => tag === '*' || tag === etag);
}

function toPublicEvent(event: PublicEventRow): PublicEventDto {
  return {
    event_id: event.event_id,
    title: event.title,
    summary: summarize(event.description),
    organizer_name: event.organizer_name,
    department: event.department?.trim() || null,
    location: event.location,
    event_started: event.event_started.toISOString(),
    event_ended: event.event_ended.toISOString(),
    participants: event.participants,
    max_participants: event.max_participants,
    has_image: event.images.length > 0,
  };
}

/** First paragraph, cut on a word boundary. */
function summarize(description: string): string {
  const text = description
    .trim()
    .split(/\n\s*\n/)[0]
    .replace(/\s+/g, ' ');
  if (text.length <= PUBLIC_EVENT_SUMMARY_MAX_LENGTH) return text;
  const cut = text.slice(0, PUBLIC_EVENT_SUMMARY_MAX_LENGTH);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:-]+$/, '')}…`;
}
