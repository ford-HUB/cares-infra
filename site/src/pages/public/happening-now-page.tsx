import dayjs from 'dayjs'
import { RotateCw } from 'lucide-react'
import { DownloadAppButton } from '../../components/public/happening-now/download-app-button'
import { HappeningNowSkeleton } from '../../components/public/happening-now/happening-now-skeleton'
import { LandingPageHeader } from '../../components/public/landing-page-header'
import { MainEventCard } from '../../components/public/happening-now/main-event-card'
import { OngoingEventRow } from '../../components/public/happening-now/ongoing-event-row'
import { UpcomingEventTile } from '../../components/public/happening-now/upcoming-event-tile'
import { HAPPENING_NOW_HEADER } from '../../constants/happening-now'
import { LANDING_CONDENSED, LANDING_CONTAINER } from '../../constants/landing-bulletin'
import { useHappeningNow } from '../../hooks/use-happening-now'

/**
 * Every CARES event running today, laid out like an event card: the headline
 * event first, the rest in running order, then what's coming up next.
 */
export default function HappeningNowPage() {
  const { events, error, loading, retry } = useHappeningNow()
  const [mainEvent, ...otherOngoing] = events?.ongoing ?? []
  const upcoming = events?.upcoming ?? []

  return (
    // Sage ground, so the banner's curved bottom runs straight into the page.
    <main className="flex-1 bg-[var(--cares-about-bg)]">
      {/* Same banner as the home page's Achievements section: photos blended into the green, centred title. */}
      <LandingPageHeader
        {...HAPPENING_NOW_HEADER}
        description={`Today, ${dayjs().format('dddd, MMMM D')}. ${HAPPENING_NOW_HEADER.description}`}
        headingLevel="h1"
      />

      {/* Pulled up so the main card sits on the banner's curve, as before line 73: no empty band between them. */}
      <div className={`${LANDING_CONTAINER} relative -mt-12 space-y-14 pb-20 sm:-mt-16`}>
        {loading ? (
          <HappeningNowSkeleton />
        ) : !events ? (
          <section
            role="alert"
            className="rounded-3xl bg-white px-6 py-14 text-center shadow-sm ring-1 ring-[var(--cares-border)]"
          >
            <h2
              className={`${LANDING_CONDENSED} text-2xl font-semibold tracking-wide text-[var(--cares-heading)] uppercase`}
            >
              Today&rsquo;s events could not be loaded
            </h2>
            <p className="mx-auto mt-2 max-w-md text-[14px] text-[var(--cares-body)]">{error}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--cares-primary)] px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--cares-primary-hover)] focus-visible:ring-2 focus-visible:ring-[var(--cares-primary)] focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              <RotateCw aria-hidden className="h-4 w-4" />
              Try again
            </button>
          </section>
        ) : (
          <>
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
              <section className="rounded-3xl bg-white px-6 py-14 text-center shadow-sm ring-1 ring-[var(--cares-border)]">
                <h2
                  className={`${LANDING_CONDENSED} text-2xl font-semibold tracking-wide text-[var(--cares-heading)] uppercase`}
                >
                  No event is happening today
                </h2>
                <p className="mx-auto mt-2 max-w-md text-[14px] text-[var(--cares-body)]">
                  {upcoming.length > 0
                    ? 'Have a look at what\u2019s coming up below and save your spot in the CARES app.'
                    : 'New events are posted in the CARES app. Check back soon.'}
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
          </>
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
