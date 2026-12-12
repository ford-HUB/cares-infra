import { z } from 'zod';

/** The Happening Now page's longest summary; the full description stays in the app. */
export const PUBLIC_EVENT_SUMMARY_MAX_LENGTH = 220;

/**
 * Per client IP, per minute, on the public (no sign-in) routes. Generous for a
 * school network where many visitors share one IP; the page itself asks for the
 * feed once per visit and every 5 minutes, and images are browser-cached.
 */
export const PUBLIC_RATE_LIMIT_WINDOW_MS = 60_000;
export const PUBLIC_FEED_RATE_LIMIT = 120;
export const PUBLIC_IMAGE_RATE_LIMIT = 600;

/** The throttler these routes use; signed-in routes have none. */
export const PUBLIC_THROTTLER = 'public';

/** What a visitor over the limit reads, instead of the library's "ThrottlerException: Too Many Requests". */
export const PUBLIC_RATE_LIMIT_MESSAGE =
  'Too many requests. Please wait a minute and try again.';

/** How many running events the public page lists at most. */
export const PUBLIC_ONGOING_EVENT_LIMIT = 20;

/** How many upcoming events the public page lists. */
export const PUBLIC_UPCOMING_EVENT_LIMIT = 10;

/**
 * One event as the public site shows it: what the event poster would say,
 * and counts only. No names, contacts or attendance of any person.
 */
export const PublicEventSchema = z.object({
  event_id: z.number().int(),
  title: z.string(),
  summary: z.string(),
  organizer_name: z.string(),
  department: z.string().nullable(),
  location: z.string(),
  event_started: z.iso.datetime(),
  event_ended: z.iso.datetime(),
  participants: z.number().int(),
  max_participants: z.number().int(),
  /** The first image streams from `GET v1/public-events/:id/image`. */
  has_image: z.boolean(),
});

export const HappeningNowResponseSchema = z.object({
  /** Running right now, the biggest first (the page's main card). */
  ongoing: z.array(PublicEventSchema),
  /** Starting later, soonest first. */
  upcoming: z.array(PublicEventSchema),
});
