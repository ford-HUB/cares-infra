import { useEffect, useState } from 'react'
import { getRegisteredCounts } from '../services/event-service'
import type { EventRegisteredCounts } from '../types/event'

/** Loads who a re-open would notify; null while loading, when it failed, or with no event. */
export function useRegisteredCounts(eventId: number | null): EventRegisteredCounts | null {
  const [loaded, setLoaded] = useState<{ eventId: number; counts: EventRegisteredCounts } | null>(
    null,
  )

  useEffect(() => {
    if (eventId === null) return
    let cancelled = false
    void getRegisteredCounts(eventId).then((result) => {
      if (!cancelled && result.success) setLoaded({ eventId, counts: result.data })
    })
    return () => {
      cancelled = true
    }
  }, [eventId])

  // Counts from a previously opened event never show for this one.
  return loaded && loaded.eventId === eventId ? loaded.counts : null
}
