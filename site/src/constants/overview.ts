import type { CommunitySegment, EventState, LiveEventState } from '../types/overview'

/** The attendance and report breakdowns reuse the `department-statistics.ts` maps. */

export const COMMUNITY_SEGMENT_ORDER: CommunitySegment[] = [
  'volunteers',
  'beneficiaries',
  'donors',
  'staff',
]

export const COMMUNITY_SEGMENT_LABELS: Record<CommunitySegment, string> = {
  volunteers: 'Volunteers',
  beneficiaries: 'Beneficiaries',
  donors: 'Donors',
  staff: 'Staff',
}

export const COMMUNITY_SEGMENT_COLOR: Record<CommunitySegment, string> = {
  volunteers: '#2a78d6',
  beneficiaries: '#7c5cbf',
  donors: '#1baf7a',
  staff: '#94a3b8',
}

export const EVENT_STATE_ORDER: EventState[] = [
  'upcoming',
  'ongoing',
  'completed',
  'cancelled',
]

export const EVENT_STATE_LABELS: Record<EventState, string> = {
  upcoming: 'Upcoming',
  ongoing: 'Ongoing',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export const EVENT_STATE_COLOR: Record<EventState, string> = {
  upcoming: '#2a78d6',
  ongoing: '#059669',
  completed: '#64748b',
  cancelled: '#e11d48',
}

export const OVERVIEW_GAUGE_COLOR = {
  verification: '#2a78d6',
  completion: '#059669',
  growth: '#7c5cbf',
  approval: '#059669',
} as const

export const OVERVIEW_EMPTY_FILL = '#e5e7eb'

export const OVERVIEW_DONUT_HEIGHT = 'h-52'
export const OVERVIEW_GAUGE_HEIGHT = 'h-40'
export const OVERVIEW_BAR_HEIGHT = 'h-56'
export const OVERVIEW_SEGMENT_HEIGHT = 'h-16'

export const LIVE_EVENT_STATE_LABELS: Record<LiveEventState, string> = {
  ongoing: 'In progress',
  upcoming: 'Later today',
}

/** Badge per state: emerald = running now, gray = not started yet. */
export const LIVE_EVENT_STATE_BADGE: Record<LiveEventState, string> = {
  ongoing: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  upcoming: 'border-gray-200 bg-gray-50 text-gray-600',
}

export const LIVE_EVENT_STATE_DOT: Record<LiveEventState, string> = {
  ongoing: 'bg-emerald-500 animate-pulse',
  upcoming: 'bg-gray-300',
}

/** Capacity bar fills: credited, on site (not yet credited), registered (not on site). */
export const LIVE_EVENT_BAR = {
  completed: 'bg-emerald-600',
  checkedIn: 'bg-emerald-400',
  registered: 'bg-sky-300',
} as const

export const LIVE_EVENT_ROW_SKELETONS = 3
/** Re-reads the clock so "% of schedule elapsed" moves without a refetch. */
export const LIVE_EVENT_CLOCK_MS = 60_000
