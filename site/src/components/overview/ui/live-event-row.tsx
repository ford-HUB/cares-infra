import { CalendarClock, HandCoins, MapPin } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatTimeOfDay,
  formatTimeRange,
} from '../../../constants/formatting'
import {
  LIVE_EVENT_BAR,
  LIVE_EVENT_STATE_BADGE,
  LIVE_EVENT_STATE_DOT,
  LIVE_EVENT_STATE_LABELS,
} from '../../../constants/overview'
import type { LiveEvent } from '../../../types/overview'

interface LiveEventRowProps {
  event: LiveEvent
  /** Epoch ms, ticked by the parent. */
  now: number
}

/** Share of `capacity`, clamped; a 0 capacity yields an empty bar, never NaN. */
function share(value: number, capacity: number): number {
  if (capacity <= 0) return 0
  return Math.min(100, Math.max(0, (value / capacity) * 100))
}

function scheduleElapsed(event: LiveEvent, now: number): number {
  const start = Date.parse(event.startsAt)
  const end = Date.parse(event.endsAt)
  if (!(end > start)) return 0
  return Math.min(1, Math.max(0, (now - start) / (end - start)))
}

export function LiveEventRow({ event, now }: LiveEventRowProps) {
  // Each fill is the part not already counted by the stronger state.
  const onSiteOnly = Math.max(0, event.checkedIn - event.completed)
  const registeredOnly = Math.max(0, event.registered - Math.max(event.checkedIn, event.completed))
  const capacity = Math.max(event.capacity, event.registered)
  const elapsed = scheduleElapsed(event, now)
  const takesDonations = event.acceptsFunds || event.acceptsGoods

  return (
    <li className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 lg:flex-row lg:items-center lg:gap-6">
      <div className="min-w-0 lg:w-[42%]">
        <div className="flex min-w-0 items-center gap-2">
          <span aria-hidden className={cn('h-2 w-2 shrink-0 rounded-full', LIVE_EVENT_STATE_DOT[event.state])} />
          <p className="truncate text-[13px] font-semibold text-gray-900" title={event.title}>
            {event.title}
          </p>
          <Badge variant="outline" className={cn('shrink-0', LIVE_EVENT_STATE_BADGE[event.state])}>
            {LIVE_EVENT_STATE_LABELS[event.state]}
          </Badge>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-gray-500">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <CalendarClock aria-hidden className="h-3.5 w-3.5" />
            {formatTimeRange(event.startsAt, event.endsAt)}
          </span>
          <span className="inline-flex min-w-0 items-center gap-1">
            <MapPin aria-hidden className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate" title={event.location}>{event.location}</span>
          </span>
          {event.department && <span className="truncate">{event.department}</span>}
        </div>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2 text-[12px] tabular-nums">
          <span className="text-gray-700">
            <span className="text-[15px] font-semibold text-gray-900">{formatNumber(event.checkedIn)}</span>{' '}
            on site · {formatNumber(event.registered)} registered
          </span>
          <span className="text-gray-400">of {formatNumber(event.capacity)} slots</span>
        </div>
        <div
          className="mt-1.5 flex h-2 w-full overflow-hidden rounded-full bg-gray-100"
          role="img"
          aria-label={`${event.completed} credited, ${event.checkedIn} on site, ${event.registered} registered of ${event.capacity} slots`}
        >
          <div className={LIVE_EVENT_BAR.completed} style={{ width: `${share(event.completed, capacity)}%` }} />
          <div className={LIVE_EVENT_BAR.checkedIn} style={{ width: `${share(onSiteOnly, capacity)}%` }} />
          <div className={LIVE_EVENT_BAR.registered} style={{ width: `${share(registeredOnly, capacity)}%` }} />
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 text-[11px] text-gray-400 tabular-nums">
          <span>
            {event.state === 'ongoing'
              ? `${formatPercent(elapsed)} of the schedule elapsed · ${formatNumber(event.completed)} credited`
              : `Starts at ${formatTimeOfDay(event.startsAt)} · ${formatNumber(event.registered)} pre-registered`}
          </span>
          {takesDonations && (
            <span className="inline-flex items-center gap-1">
              <HandCoins aria-hidden className="h-3 w-3" />
              {formatNumber(event.donationsConfirmed)} confirmed
              {event.donationsAmount > 0 && ` · ${formatCurrency(event.donationsAmount)}`}
            </span>
          )}
        </div>
      </div>
    </li>
  )
}
