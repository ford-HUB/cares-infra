import { Clock, MapPin, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatEventTime } from '../../../constants/happening-now'
import type { PublicEvent } from '../../../types/happening-now'

/** Time, venue and volunteers, one icon each. */
export function EventMeta({
  event,
  className,
  showVolunteers = true,
}: {
  event: PublicEvent
  className?: string
  showVolunteers?: boolean
}) {
  return (
    <ul className={cn('flex flex-wrap items-center gap-x-4 gap-y-1', className)}>
      <li className="flex items-center gap-1.5">
        <Clock aria-hidden className="h-3.5 w-3.5 shrink-0 opacity-70" />
        {formatEventTime(event)}
      </li>
      <li className="flex min-w-0 items-center gap-1.5">
        <MapPin aria-hidden className="h-3.5 w-3.5 shrink-0 opacity-70" />
        <span className="truncate">{event.venue}</span>
      </li>
      {showVolunteers && (
        <li className="flex items-center gap-1.5">
          <Users aria-hidden className="h-3.5 w-3.5 shrink-0 opacity-70" />
          {event.volunteers} volunteers
        </li>
      )}
    </ul>
  )
}

/** A pulsing dot with "Live now"; the pulse stops for reduced motion. */
export function LiveBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-bold tracking-wider text-white uppercase',
        className,
      )}
    >
      <span aria-hidden className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75 motion-reduce:animate-none" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
      </span>
      Live now
    </span>
  )
}
