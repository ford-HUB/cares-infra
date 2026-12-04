import dayjs from 'dayjs'
import type { EventCategory, EventStatus } from '../types/event'
import { BookOpen, Droplets, Heart, Package, Shirt, Stethoscope, Utensils } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export const EVENT_CATEGORIES: EventCategory[] = [
  'School',
  'Community',
  'Emergency',
  'Donation Drive',
  'Charity',
  'Relief Program',
  'Health',
  'Outreach',
  'Training',
  'Seminar',
  'Others',
]

export const EVENT_STATUSES: EventStatus[] = [
  'Upcoming',
  'Ongoing',
  'Completed',
  'Cancelled',
]

export const ALL_DEPARTMENTS = 'All Departments'

export const DEPARTMENT_COURSES: Record<string, string[]> = {
  'College of Maritime Engineering': [
    'BSMarE - Bachelor of Science in Marine Engineering',
  ],
  'College of Teacher Education (BSED)': [
    'BSED - Bachelor of Secondary Education',
  ],
  'College of Maritime Transportation': [
    'BSMT - Bachelor of Science in Marine Transportation',
  ],
  'College of Nursing': [
    'BSN - Bachelor of Science in Nursing',
  ],
  'Senior High School Department': [
    'SHS - Senior High School',
  ],
  'College of Teacher Education (BEED)': [
    'BEED - Bachelor of Elementary Education',
  ],
  'College of Business and Accountancy': [
    'BSA - Bachelor of Science in Accountancy',
    'BSBA - Bachelor of Science in Business Administration',
    'BSMA - Bachelor of Science in Management Accounting',
  ],
  'College of Computer Studies': [
    'BSIT - Bachelor of Science in Information Technology',
    'BSCS - Bachelor of Science in Computer Science',
  ],
  'College of Criminology': [
    'BSCrim - Bachelor of Science in Criminology',
  ],
  'College of Customs Administration': [
    'BSCA - Bachelor of Science in Customs Administration',
  ],
  'College of Engineering': [
    'BSCE - Bachelor of Science in Civil Engineering',
    'BSEE - Bachelor of Science in Electrical Engineering',
    'BSECE - Bachelor of Science in Electronics Engineering',
    'BSME - Bachelor of Science in Mechanical Engineering',
    'BSIE - Bachelor of Science in Industrial Engineering',
    'BSCpE - Bachelor of Science in Computer Engineering',
  ],
  'College of Hospitality and Tourism Management': [
    'BSHM - Bachelor of Science in Hospitality Management',
    'BSTM - Bachelor of Science in Tourism Management',
  ],
  'Basic Education (Junior High School)': [
    'JHS - Junior High School',
  ],
  'Basic Education (Elementary)': [
    'ES - Elementary School',
  ],
  'Non-Teaching Personnel': [
    'NT - Non-Teaching Personnel',
  ],
}

export const EVENT_DEPARTMENTS = Object.keys(DEPARTMENT_COURSES)

/** Loose compare: department is free text on both profile and event. */
export function isEventInDepartment(
  eventDepartment: string | undefined,
  department: string,
): boolean {
  const scope = department.trim().toLowerCase()
  if (!scope) return false
  return (eventDepartment ?? '').trim().toLowerCase() === scope
}

export const EVENT_IMAGE_MAX_COUNT = 3
export const EVENT_IMAGE_MAX_BYTES = 3 * 1024 * 1024

/** `datetime-local` value for midnight today: the earliest a start/end may be picked. */
export function todayDatetimeLocalMin(): string {
  return dayjs().startOf('day').format('YYYY-MM-DDTHH:mm')
}

/** True when the value falls on a day before today (local clock). */
export function isBeforeToday(value: string): boolean {
  const date = dayjs(value)
  return date.isValid() && date.isBefore(dayjs().startOf('day'))
}

/** Status can lag the clock until the server sweep runs, so the end time also counts. */
export function isEventCompleted(event: { status: EventStatus; event_ended: string }): boolean {
  if (event.status === 'Completed') return true
  return event.status !== 'Cancelled' && dayjs(event.event_ended).isBefore(dayjs())
}

/** Past its end time; a cancelled event can then no longer be re-opened (the server refuses too). */
export function hasEventEnded(event: { event_ended: string }): boolean {
  return !dayjs(event.event_ended).isAfter(dayjs())
}

/** Closed (completed or cancelled) events stay in the main list this long; matches the server. */
export const HOUSEKEEPING_BUFFER_DAYS = 3

/** The server dates it; past that moment the event is listed only under Housekeeping. */
export function isInHousekeeping(event: { housekeeping_at?: string | null }): boolean {
  return Boolean(event.housekeeping_at) && !dayjs(event.housekeeping_at).isAfter(dayjs())
}

/** Joins a parent and its sub item into the event's saved organizer text. */
export const ORGANIZER_SEPARATOR = ' - '

/** Matches the server; parent + sub item must fit the 255-character organizer text. */
export const ORGANIZER_NAME_MAX = 120

/** e.g. `Computer Science - Juan Dela Cruz`, or the parent alone. */
export function organizerLabel(parent: string, child?: string): string {
  return child ? `${parent}${ORGANIZER_SEPARATOR}${child}` : parent
}

const MINUTES_PER_HOUR = 60
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR
const EVENT_DATETIME_FORMAT = 'MMM D, YYYY · h:mm A'

export interface EventDurationSummary {
  totalHours: number
  /** e.g. "36.5 hours" or "45 minutes". */
  totalHoursLabel: string
  /** Human breakdown, e.g. "1 day and a half" or "3 hours 30 minutes". */
  friendlyLabel: string
  /** >= 24h. */
  spansMultipleDays: boolean
  /** Formatted start, e.g. "Jul 3, 2026 · 8:00 AM". */
  startLabel: string
  endLabel: string
}

function pluralize(value: number, unit: string): string {
  return `${value} ${unit}${value === 1 ? '' : 's'}`
}

/** Null when either bound is missing or the range isn't positive. */
export function summarizeEventDuration(
  start?: string,
  end?: string,
): EventDurationSummary | null {
  if (!start || !end) return null
  const startDate = dayjs(start)
  const endDate = dayjs(end)
  if (!startDate.isValid() || !endDate.isValid()) return null

  const totalMinutes = endDate.diff(startDate, 'minute')
  if (totalMinutes <= 0) return null

  const totalHours = Math.round((totalMinutes / MINUTES_PER_HOUR) * 100) / 100
  const days = Math.floor(totalMinutes / MINUTES_PER_DAY)
  const remainingMinutes = totalMinutes % MINUTES_PER_DAY
  const hours = Math.floor(remainingMinutes / MINUTES_PER_HOUR)
  const minutes = remainingMinutes % MINUTES_PER_HOUR

  let friendlyLabel: string
  if (days >= 1) {
    if (hours === 12 && minutes === 0) {
      friendlyLabel = `${pluralize(days, 'day')} and a half`
    } else {
      const parts = [pluralize(days, 'day')]
      if (hours > 0) parts.push(pluralize(hours, 'hour'))
      if (minutes > 0) parts.push(pluralize(minutes, 'minute'))
      friendlyLabel = parts.join(' ')
    }
  } else if (hours >= 1) {
    friendlyLabel =
      minutes > 0
        ? `${pluralize(hours, 'hour')} ${pluralize(minutes, 'minute')}`
        : pluralize(hours, 'hour')
  } else {
    friendlyLabel = pluralize(minutes, 'minute')
  }

  const totalHoursLabel =
    totalMinutes < MINUTES_PER_HOUR
      ? pluralize(minutes, 'minute')
      : `${totalHours % 1 === 0 ? totalHours : totalHours.toFixed(1)} hours`

  return {
    totalHours,
    totalHoursLabel,
    friendlyLabel,
    spansMultipleDays: days >= 1,
    startLabel: startDate.format(EVENT_DATETIME_FORMAT),
    endLabel: endDate.format(EVENT_DATETIME_FORMAT),
  }
}

export interface GoodsTypeOption {
  id: string
  name: string
  icon: LucideIcon
  color: string
  borderColor: string
  bgColor: string
}

export const GOODS_TYPE_OPTIONS: GoodsTypeOption[] = [
  {
    id: 'food',
    name: 'Food',
    icon: Utensils,
    color: 'text-orange-600',
    borderColor: 'border-orange-400',
    bgColor: 'bg-orange-50',
  },
  {
    id: 'clothing',
    name: 'Clothing',
    icon: Shirt,
    color: 'text-blue-600',
    borderColor: 'border-blue-400',
    bgColor: 'bg-blue-50',
  },
  {
    id: 'medicine',
    name: 'Medicine',
    icon: Stethoscope,
    color: 'text-red-600',
    borderColor: 'border-red-400',
    bgColor: 'bg-red-50',
  },
  {
    id: 'books',
    name: 'Books',
    icon: BookOpen,
    color: 'text-purple-600',
    borderColor: 'border-purple-400',
    bgColor: 'bg-purple-50',
  },
  {
    id: 'hygiene',
    name: 'Hygiene',
    icon: Droplets,
    color: 'text-cyan-600',
    borderColor: 'border-cyan-400',
    bgColor: 'bg-cyan-50',
  },
  {
    id: 'supplies',
    name: 'Supplies',
    icon: Package,
    color: 'text-gray-600',
    borderColor: 'border-gray-400',
    bgColor: 'bg-gray-50',
  },
  {
    id: 'other',
    name: 'Other',
    icon: Heart,
    color: 'text-pink-600',
    borderColor: 'border-pink-400',
    bgColor: 'bg-pink-50',
  },
]

export const DEFAULT_MAP_CENTER: [number, number] = [123.8854, 10.3157]

/** Cebu province, `[[minLng, minLat], [maxLng, maxLat]]`. */
export const CEBU_PROVINCE_BOUNDS: [[number, number], [number, number]] = [
  [123.15, 9.35],
  [124.35, 11.35],
]

export const CEBU_BOUNDS_PADDING = 32

export const EVENT_PIN_FOCUS_ZOOM = 15
