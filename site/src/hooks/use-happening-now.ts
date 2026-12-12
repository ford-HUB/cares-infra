import { useEffect, useState } from 'react'
import {
  HAPPENING_NOW_REFRESH_MS,
  HAPPENING_NOW_UNAVAILABLE_MESSAGE,
} from '../constants/public-events'
import { fetchHappeningNow } from '../services/public-event-service'
import type { HappeningNow } from '../types/happening-now'

interface HappeningNowState {
  events: HappeningNow | null
  error: string | null
  loaded: boolean
}

/**
 * Today's events for the public page. Refreshes while the tab is visible, so
 * an event that starts or ends while someone is reading moves on its own.
 * A failed refresh keeps the last list instead of blanking the page.
 * Nothing is fetched until `enabled` (the home page turns it on when the
 * section nears the screen), so home visitors who never scroll there cost nothing.
 */
export function useHappeningNow(enabled = true) {
  const [state, setState] = useState<HappeningNowState>({
    events: null,
    error: null,
    loaded: false,
  })
  // Bumped by Retry; the effect refetches when it changes.
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    const load = () =>
      void fetchHappeningNow().then((response) => {
        if (cancelled) return
        setState((previous) =>
          response.success && response.data
            ? { events: response.data, error: null, loaded: true }
            : {
                ...previous,
                error: response.message ?? HAPPENING_NOW_UNAVAILABLE_MESSAGE,
                loaded: true,
              },
        )
      })

    load()
    const timer = window.setInterval(() => {
      if (!document.hidden) load()
    }, HAPPENING_NOW_REFRESH_MS)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [attempt, enabled])

  return {
    ...state,
    loading: !state.loaded,
    retry: () => setAttempt((count) => count + 1),
  }
}
