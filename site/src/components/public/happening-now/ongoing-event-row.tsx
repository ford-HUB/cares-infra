import { LANDING_CONDENSED } from '../../../constants/landing-bulletin'
import type { PublicEvent } from '../../../types/happening-now'
import { EventMeta, LiveBadge } from './event-meta'

/** One of the other events running today, numbered like a running order. */
export function OngoingEventRow({ event, order }: { event: PublicEvent; order: number }) {
  return (
    <li className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
      <div className="flex items-center gap-4 sm:contents">
        <span
          aria-hidden
          className={`${LANDING_CONDENSED} w-10 shrink-0 text-3xl font-semibold text-[var(--cares-about-sage-deep)] tabular-nums`}
        >
          {String(order).padStart(2, '0')}
        </span>
        <img
          src={event.photo}
          alt=""
          className="h-20 w-28 shrink-0 rounded-xl object-cover sm:h-24 sm:w-36"
        />
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-[12px] font-medium text-[var(--cares-primary-hover)]">{event.organizer}</p>
        <h3
          className={`${LANDING_CONDENSED} text-xl leading-tight font-semibold tracking-wide text-[var(--cares-heading)] uppercase sm:text-2xl`}
        >
          {event.title}
        </h3>
        <p className="text-[13px] text-[var(--cares-body)]">{event.summary}</p>
        <EventMeta event={event} className="pt-1 text-[12px] text-[var(--cares-muted)]" />
      </div>

      <LiveBadge className="self-start sm:self-center" />
    </li>
  )
}
