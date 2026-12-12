import caresBannerVdrc from '../assets/landing_page/photos/cares-banner-vdrc.jpg'
import { API_BASE_URL } from '../config/api-config'

/** Public, no sign-in: today's ongoing and upcoming events for the Happening Now page. */
export const HAPPENING_NOW_API_PATH = '/api/v1/public-events/happening-now'

/** A listed event's first photo, streamed by the server from the private bucket. */
export function publicEventImageUrl(eventId: number): string {
  return `${API_BASE_URL}/api/v1/public-events/${eventId}/image`
}

/** Shown for an event that has no photo of its own. */
export const PUBLIC_EVENT_FALLBACK_PHOTO = caresBannerVdrc

/**
 * The only failure text visitors see. Server messages and API paths never
 * reach the page (they mean nothing to a visitor and expose internals).
 */
export const HAPPENING_NOW_UNAVAILABLE_MESSAGE =
  'We\u2019ll keep checking. Please check back in a few minutes.'

/** A server that accepts the request but never answers would leave the skeleton up forever. */
export const HAPPENING_NOW_TIMEOUT_MS = 12_000

/** Events start and end through the day, so an open page refreshes this often. */
export const HAPPENING_NOW_REFRESH_MS = 5 * 60_000

/** While the events can't be loaded there is no Try again button, so the section re-checks this often on its own. */
export const HAPPENING_NOW_ERROR_RETRY_MS = 45_000
