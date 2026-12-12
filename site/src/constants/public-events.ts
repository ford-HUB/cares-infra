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

/** Events start and end through the day, so an open page refreshes this often. */
export const HAPPENING_NOW_REFRESH_MS = 5 * 60_000
