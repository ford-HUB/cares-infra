import dayjs from 'dayjs'
import { Users } from 'lucide-react'
import { LANDING_CONDENSED } from '../../../constants/landing-bulletin'
import { formatEventSlots, formatEventTime } from '../../../constants/happening-now'
import type { PublicEvent } from '../../../types/happening-now'
import { EventPhoto } from './event-photo'

/**
 * A portrait photo tile with a date tab, for the "coming up" grid. The tab and
 * text are in the flow, and only the photo layer clips (overflow-hidden on the
 * tile itself would pin aspect-ratio to a fixed height). So aspect-[3/4] stays a
 * minimum, and a narrow tile grows taller for its text instead of cutting it off.
 */
export function UpcomingEventTile({ event }: { event: PublicEvent }) {
  const date = dayjs(event.startsAt)

  return (
    <article className="group relative isolate flex aspect-[3/4] flex-col justify-between gap-3 rounded-2xl bg-[var(--cares-about-poster)] text-white shadow-md ring-1 ring-black/5">
      <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden rounded-2xl">
        <EventPhoto
          src={event.photo}
          className="h-full w-full"
          imgClassName="transition-[opacity,transform] group-hover:scale-105 motion-reduce:group-hover:scale-100"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--cares-about-poster)] via-[var(--cares-about-poster)]/55 to-transparent" />
      </div>

      <div className="mt-3 ml-3 flex flex-col items-center self-start rounded-xl bg-white px-2.5 py-1.5 text-[var(--cares-about-poster)] shadow-sm">
        <span className="text-[10px] font-bold tracking-widest uppercase">{date.format('MMM')}</span>
        <span className={`${LANDING_CONDENSED} text-2xl leading-none font-semibold`}>
          {date.format('D')}
        </span>
      </div>

      <div className="space-y-1.5 p-4">
        <p className="text-[11px] font-medium text-[#f3e5bf]">
          {/* `Tue` on phone tiles, `Tuesday` once there is room. */}
          <span className="sm:hidden">{date.format('ddd')}</span>
          <span className="hidden sm:inline">{date.format('dddd')}</span> ·{' '}
          {formatEventTime(event)}
        </p>
        <h3
          className={`${LANDING_CONDENSED} text-lg leading-tight font-semibold tracking-wide uppercase sm:text-xl`}
        >
          {event.title}
        </h3>
        <p className="line-clamp-1 text-[12px] text-white/75">{event.venue}</p>
        <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium backdrop-blur">
          <Users aria-hidden className="h-3 w-3" />
          {formatEventSlots(event)}
        </p>
      </div>
    </article>
  )
}
