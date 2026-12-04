import { ArrowRight, CalendarCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, CardContent } from '@/components/ui/card'
import { formatNumber } from '../../../constants/formatting'
import { LIVE_EVENT_BAR, LIVE_EVENT_CLOCK_MS } from '../../../constants/overview'
import { ADMIN_EVENT_LIST_PATH } from '../../../constants/routes'
import { useClockTick } from '../../../hooks/use-clock-tick'
import type { LiveEvent } from '../../../types/overview'
import { LiveEventRow } from './live-event-row'

interface LiveEventsCardProps {
  events: LiveEvent[]
  /** "your department's" for coordinators. */
  scopeLabel: string
}

const LEGEND = [
  { label: 'Credited', className: LIVE_EVENT_BAR.completed },
  { label: 'On site', className: LIVE_EVENT_BAR.checkedIn },
  { label: 'Registered', className: LIVE_EVENT_BAR.registered },
]

/** Events running now plus the rest of today, each with its turnout against capacity. */
export function LiveEventsCard({ events, scopeLabel }: LiveEventsCardProps) {
  const now = useClockTick(LIVE_EVENT_CLOCK_MS, events.length > 0)
  const ongoing = events.filter((event) => event.state === 'ongoing')
  const onSite = ongoing.reduce((sum, event) => sum + event.checkedIn, 0)
  const registered = ongoing.reduce((sum, event) => sum + event.registered, 0)

  return (
    <Card size="sm" className="mb-4 min-w-0 shadow-sm">
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <CalendarCheck aria-hidden className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-gray-900">Happening today</p>
              <p className="text-[12px] text-gray-500">
                {scopeLabel} events in progress now and starting later today.
              </p>
            </div>
          </div>
          <div className="flex items-end gap-5">
            <div className="text-right">
              <p className="text-2xl leading-tight font-semibold text-gray-900 tabular-nums">
                {formatNumber(ongoing.length)}
              </p>
              <p className="text-[11px] text-gray-400">in progress</p>
            </div>
            <div className="text-right">
              <p className="text-lg leading-tight font-semibold text-gray-900 tabular-nums">
                {formatNumber(onSite)}
                <span className="text-[12px] font-normal text-gray-400"> / {formatNumber(registered)}</span>
              </p>
              <p className="text-[11px] text-gray-400">volunteers on site</p>
            </div>
          </div>
        </div>

        {events.length === 0 ? (
          <p className="rounded-lg bg-gray-50 px-3 py-4 text-center text-[13px] text-gray-500">
            No events are running or scheduled for the rest of today.
          </p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {events.map((event) => (
              <LiveEventRow key={event.id} event={event} now={now} />
            ))}
          </ul>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2">
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-500">
            {LEGEND.map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1.5">
                <span aria-hidden className={`h-2 w-2 rounded-full ${item.className}`} />
                {item.label}
              </span>
            ))}
          </div>
          <Link
            to={ADMIN_EVENT_LIST_PATH}
            className="inline-flex items-center gap-1 rounded-md text-[12px] font-medium text-[var(--cares-primary)] hover:underline focus-visible:ring-2 focus-visible:ring-[var(--cares-primary)] focus-visible:outline-none"
          >
            All events
            <ArrowRight aria-hidden className="h-3.5 w-3.5" />
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
