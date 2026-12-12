import { LANDING_CONDENSED } from '../../../constants/landing-bulletin'
import type { PublicEvent } from '../../../types/happening-now'
import { EventMeta, LiveBadge } from './event-meta'

/** The headline event: a full-bleed photo with the details laid over its lower half. */
export function MainEventCard({ event }: { event: PublicEvent }) {
  return (
    <article className="relative isolate overflow-hidden rounded-3xl bg-[var(--cares-about-poster)] shadow-[0_24px_60px_-24px_rgba(8,28,21,0.55)] ring-1 ring-white/15">
      <img
        src={event.photo}
        alt=""
        className="absolute inset-0 -z-10 h-full w-full object-cover"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-t from-[var(--cares-about-poster)] via-[var(--cares-about-poster)]/70 to-transparent"
      />

      <div className="flex min-h-[26rem] flex-col justify-end gap-4 p-6 text-white sm:min-h-[30rem] sm:p-10 lg:min-h-[34rem]">
        <div className="flex flex-wrap items-center gap-2">
          <LiveBadge />
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold tracking-wider uppercase backdrop-blur">
            Main event
          </span>
        </div>

        <div className="max-w-3xl space-y-2">
          <p className="text-[13px] font-medium text-[#f3e5bf]">{event.organizer}</p>
          <h2
            className={`${LANDING_CONDENSED} text-4xl leading-[1.05] font-semibold tracking-wide uppercase sm:text-6xl`}
          >
            {event.title}
          </h2>
          <p className="max-w-2xl text-[15px] leading-relaxed text-white/85">{event.summary}</p>
        </div>

        <EventMeta event={event} className="text-[13px] text-white/90" />
      </div>
    </article>
  )
}
