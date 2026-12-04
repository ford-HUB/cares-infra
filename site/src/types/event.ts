import type { Geometry } from 'geojson'

export type EventStatus = 'Upcoming' | 'Ongoing' | 'Completed' | 'Cancelled'

export type EventCategory =
  | 'School'
  | 'Community'
  | 'Emergency'
  | 'Donation Drive'
  | 'Charity'
  | 'Relief Program'
  | 'Health'
  | 'Outreach'
  | 'Training'
  | 'Seminar'
  | 'Others'

export interface CaresEvent {
  event_id: number
  title: string
  description: string
  event_started: string
  event_ended: string
  location: string
  max_participants: number
  participants: number
  organizer_name: string
  category: EventCategory
  department?: string
  specified_category?: string
  event_image?: string
  event_images?: string[]
  status: EventStatus
  funds_donation: boolean
  goods_donation: boolean
  goods_types: string[]
  beneficiary_applicable: boolean
  max_beneficiaries?: number
  geojson?: Geometry | null
  area_sqm?: number | null
  marker_lat?: number | null
  marker_lng?: number | null
  /** End of a completed event or the cancellation; null while it is still open. */
  closed_at?: string | null
  /** From then on the event is listed only under Housekeeping. */
  housekeeping_at?: string | null
}

export interface EventTableRow {
  id: number
  event_id: number
  title: string
  type: string
  date: string
  dateFull: string
  startTime: string
  endTime: string
  timeRange: string
  location: string
  maxParticipants: number
  currentParticipants: number
  description: string
  event_image?: string
  organizer: string
  department?: string
  funds: boolean
  goods: boolean
  status: EventStatus
  beneficiary_applicable: boolean
  max_beneficiaries?: number
  rawEvent: CaresEvent
}

export interface DonationOptionsPayload {
  funds: boolean
  goods: boolean
  goodsTypes: string[]
}

export interface CreateEventPayload {
  title: string
  description: string
  event_started: string
  event_ended: string
  location: string
  max_participants: number
  organizer_name: string
  category: EventCategory
  department?: string
  specified_category?: string
  event_image?: File | string | null
  event_images?: (File | string)[]
  beneficiary_applicable: boolean
  max_beneficiaries?: number
  funds_donation?: boolean
  goods_donation?: boolean
  goods_types?: string[]
  geojson?: Geometry | null
  area_sqm?: number | null
  marker_lat?: number | null
  marker_lng?: number | null
}

export interface EventMapPin {
  eventId: number
  title: string
  status: EventStatus
  participants: number
  hasImage: boolean
  /** `[lng, lat]` centre of the drawn area. */
  center: [number, number]
}

/** `GET /api/v1/events/:id/record`: the completed event's housekeeping record. */
export interface EventRecord {
  event_id: number
  status: EventStatus
  /** True once the event is completed and can no longer be edited. */
  locked: boolean
  completed_at: string
  closed_at: string | null
  housekeeping_at: string | null
  last_updated_at: string
  attendance: {
    registered: number
    attended: number
    absent: number
    unresolved: number
    hours_rendered: number
  }
  certificates: { issued: number; claimed: number }
  donations: { confirmed: number; funds_total: number; goods_items: number }
  evaluations: { submitted: number; average_rating: number | null }
}

/** Entry in the organizer pick list; only top-level entries carry sub items. */
/** Registered volunteers and accepted beneficiaries of one event. */
export interface EventRegisteredCounts {
  volunteers: number
  beneficiaries: number
}

export interface EventOrganizer {
  organizer_id: string
  name: string
  parent_id: string | null
  children: { organizer_id: string; name: string }[]
}
