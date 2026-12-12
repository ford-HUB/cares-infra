import dayjs from 'dayjs'
import { CalendarDays, Info } from 'lucide-react'
import { DownloadAppButton } from '../../components/public/happening-now/download-app-button'
import { MainEventCard } from '../../components/public/happening-now/main-event-card'
import { OngoingEventRow } from '../../components/public/happening-now/ongoing-event-row'
import { UpcomingEventTile } from '../../components/public/happening-now/upcoming-event-tile'
import {
  HAPPENING_NOW_LABEL,
  HAPPENING_NOW_USES_SAMPLE_DATA,
  SAMPLE_ONGOING_EVENTS,
  SAMPLE_UPCOMING_EVENTS,
} from '../../constants/happening-now'
import { LANDING_CONDENSED, LANDING_CONTAINER } from '../../constants/landing-bulletin'

/**
 * Every CARES event running today, laid out like an event card: the headline
 * event first, the rest in running order, then what's coming up next.
 */
export default function HappeningNowPage() {
  // Sample data for now; see HAPPENING_NOW_USES_SAMPLE_DATA.
  const [mainEvent, ...otherOngoing] = SAMPLE_ONGOING_EVENTS
  const upcoming = SAMPLE_UPCOMING_EVENTS

  return (
    <main className="flex-1">
      <section className="relative overflow-hidden bg-[var(--cares-about-poster)] text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 -right-32 h-96 w-96 rounded-full bg-[var(--cares-primary-hover)] opacity-40 blur-3xl"
        />
        <div
          className={`${LANDING_CONTAINER} relative flex flex-col gap-8 pt-12 pb-40 sm:pt-16 lg:flex-row lg:items-end lg:justify-between`}
        >
          <div className="max-w-2xl space-y-4">
            <p className="inline-flex items-center gap-2 text-[13px] font-medium text-[#f3e5bf]">
              <CalendarDays aria-hidden className="h-4 w-4" />
              Today · {dayjs().format('dddd, MMMM D, YYYY')}
            </p>
            <h1
              className={`${LANDING_CONDENSED} text-5xl leading-none font-semibold tracking-wide uppercase sm:text-7xl`}
            >
              {HAPPENING_NOW_LABEL}
            </h1>
            <p className="max-w-xl text-[15px] leading-relaxed text-white/80">
              Every CARES outreach running today across Mandaue and Lapu-Lapu, and the ones coming up
              next. Get the CARES app to sign up, check in and track your service hours.
            </p>
          </div>
          <DownloadAppButton />
        </div>
      </section>

      <div className={`${LANDING_CONTAINER} relative -mt-28 space-y-14 pb-20`}>
        {HAPPENING_NOW_USES_SAMPLE_DATA && (
          <p className="relative z-10 mx-auto flex w-fit items-center gap-2 rounded-full bg-amber-50 px-3.5 py-1.5 text-[12px] font-medium text-amber-800 shadow-sm ring-1 ring-amber-200">
            <Info aria-hidden className="h-3.5 w-3.5" />
            Preview: these are sample events, not today&rsquo;s real schedule.
          </p>
        )}

        {mainEvent ? (
          <section aria-labelledby="happening-main" className="space-y-6">
            <h2 id="happening-main" className="sr-only">
              Main event today
            </h2>
            <MainEventCard event={mainEvent} />

            {otherOngoing.length > 0 && (
              <div className="space-y-3">
                <h2
                  className={`${LANDING_CONDENSED} text-2xl font-semibold tracking-wide text-[var(--cares-heading)] uppercase`}
                >
                  Also happening today
                </h2>
                <ol className="divide-y divide-[var(--cares-border)] overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[var(--cares-border)]">
                  {otherOngoing.map((event, index) => (
                    <OngoingEventRow key={event.id} event={event} order={index + 2} />
                  ))}
                </ol>
              </div>
            )}
          </section>
        ) : (
          <section className="relative z-10 rounded-3xl bg-white px-6 py-14 text-center shadow-sm ring-1 ring-[var(--cares-border)]">
            <h2
              className={`${LANDING_CONDENSED} text-2xl font-semibold tracking-wide text-[var(--cares-heading)] uppercase`}
            >
              No events running right now
            </h2>
            <p className="mx-auto mt-2 max-w-md text-[14px] text-[var(--cares-body)]">
              Nothing is on today. Have a look at what&rsquo;s coming up below and save your spot.
            </p>
          </section>
        )}

        {upcoming.length > 0 && (
          <section aria-labelledby="happening-upcoming" className="space-y-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl space-y-1.5">
                <h2
                  id="happening-upcoming"
                  className={`${LANDING_CONDENSED} text-3xl font-semibold tracking-wide text-[var(--cares-heading)] uppercase`}
                >
                  Coming up — be part of it
                </h2>
                <p className="text-[14px] leading-relaxed text-[var(--cares-body)]">
                  Every event needs hands. Pick one that fits your schedule, register in the CARES
                  app, and show up — first-timers are always welcome.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
              {upcoming.map((event) => (
                <UpcomingEventTile key={event.id} event={event} />
              ))}
            </div>
          </section>
        )}

        <section className="relative overflow-hidden rounded-3xl bg-[var(--cares-about-poster)] px-6 py-10 text-white sm:px-10">
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-[var(--cares-primary-hover)] opacity-40 blur-3xl"
          />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl space-y-2">
              <h2
                className={`${LANDING_CONDENSED} text-3xl font-semibold tracking-wide uppercase sm:text-4xl`}
              >
                Ready to lend a hand?
              </h2>
              <p className="text-[14px] leading-relaxed text-white/80">
                Download the CARES app to register for events, check in on the day and earn your
                certificate of participation.
              </p>
            </div>
            <DownloadAppButton />
          </div>
        </section>
      </div>
    </main>
  )
}
