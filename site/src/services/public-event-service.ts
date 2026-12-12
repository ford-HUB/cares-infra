import {
  HAPPENING_NOW_API_PATH,
  PUBLIC_EVENT_FALLBACK_PHOTO,
  publicEventImageUrl,
} from '../constants/public-events'
import type { HappeningNow, PublicEvent } from '../types/happening-now'
import type { ApiResponse } from '../types/portal-roles'
import { apiClient, parseApiError } from './api-client'

interface PublicEventApiResponse {
  event_id: number
  title: string
  summary: string
  organizer_name: string
  department: string | null
  location: string
  event_started: string
  event_ended: string
  participants: number
  max_participants: number
  has_image: boolean
}

interface HappeningNowEnvelope {
  ok: boolean
  message?: string
  data?: { ongoing: PublicEventApiResponse[]; upcoming: PublicEventApiResponse[] }
}

function mapEvent(event: PublicEventApiResponse): PublicEvent {
  return {
    id: String(event.event_id),
    title: event.title,
    summary: event.summary,
    organizer: event.organizer_name,
    venue: event.location,
    startsAt: event.event_started,
    endsAt: event.event_ended,
    photo: event.has_image ? publicEventImageUrl(event.event_id) : PUBLIC_EVENT_FALLBACK_PHOTO,
    volunteers: event.participants,
    // A cap of 0 means no limit was set.
    slots: event.max_participants > 0 ? event.max_participants : null,
  }
}

/** Public endpoint: the Happening Now page needs no account. */
export async function fetchHappeningNow(): Promise<ApiResponse<HappeningNow>> {
  try {
    const { data } = await apiClient.get<HappeningNowEnvelope>(HAPPENING_NOW_API_PATH)
    if (!data.ok || !data.data) {
      return { success: false, data: null, message: data.message ?? "Today's events could not be loaded" }
    }
    return {
      success: true,
      data: {
        ongoing: data.data.ongoing.map(mapEvent),
        upcoming: data.data.upcoming.map(mapEvent),
      },
      message: data.message,
    }
  } catch (error) {
    return { success: false, data: null, message: parseApiError(error) }
  }
}
