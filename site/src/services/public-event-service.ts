import { isAxiosError } from 'axios'
import {
  HAPPENING_NOW_API_PATH,
  HAPPENING_NOW_TIMEOUT_MS,
  HAPPENING_NOW_UNAVAILABLE_MESSAGE,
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

const NO_EVENTS: HappeningNow = { ongoing: [], upcoming: [] }

/** The real reason, for developers only; visitors get HAPPENING_NOW_UNAVAILABLE_MESSAGE. */
function logForDevelopers(reason: unknown) {
  if (import.meta.env.DEV) console.warn('[happening-now]', reason)
}

/**
 * Public endpoint: the Happening Now section needs no account. Never returns
 * server text: a 404 (a server without this endpoint, e.g. mid-deploy) reads
 * as no events, and any other failure (a timeout included) as the one
 * friendly message.
 */
export async function fetchHappeningNow(): Promise<ApiResponse<HappeningNow>> {
  try {
    const { data } = await apiClient.get<HappeningNowEnvelope>(HAPPENING_NOW_API_PATH, {
      timeout: HAPPENING_NOW_TIMEOUT_MS,
    })
    if (!data.ok || !data.data) {
      logForDevelopers(data.message)
      return { success: false, data: null, message: HAPPENING_NOW_UNAVAILABLE_MESSAGE }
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
    logForDevelopers(parseApiError(error))
    if (isAxiosError(error) && error.response?.status === 404) {
      return { success: true, data: NO_EVENTS }
    }
    return { success: false, data: null, message: HAPPENING_NOW_UNAVAILABLE_MESSAGE }
  }
}
