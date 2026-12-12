/** A public event card on the Happening Now page. No personal data: counts only. */
export interface PublicEvent {
  id: string
  title: string
  /** One line on what volunteers do there. */
  summary: string
  organizer: string
  venue: string
  /** ISO timestamps. */
  startsAt: string
  endsAt: string
  photo: string
  /** Volunteers registered so far. */
  volunteers: number
  /** Null when the event takes anyone who comes. */
  slots: number | null
}

/** What the public Happening Now endpoint returns, mapped for the page. */
export interface HappeningNow {
  /** Running now, the biggest first: the first is the page's main card. */
  ongoing: PublicEvent[]
  /** Starting later, soonest first. */
  upcoming: PublicEvent[]
}
