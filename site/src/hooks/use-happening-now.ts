import { useEffect, useState } from 'react'
import {
  HAPPENING_NOW_ERROR_RETRY_MS,
  HAPPENING_NOW_REFRESH_MS,
} from '../constants/public-events'
import { fetchHappeningNow } from '../services/public-event-service'
import type { HappeningNow } from '../types/happening-now'

interface HappeningNowState {
  events: HappeningNow | null
  /** The last load failed (the last list, if any, is kept on screen). */
  failed: boolean
  loaded: boolean
}

/**
 * Today's events for the public section. Refreshes while the tab is visible, so
 * an event that starts or ends while someone is reading moves on its own.
 * A failed refresh keeps the last list instead of blanking the section.
 *
 * There is no Try again button: after a failure it re-checks every
 * HAPPENING_NOW_ERROR_RETRY_MS, and right away when the browser comes back
 * online or the tab is shown again, then shows the events as soon as they load.
 *
 * Nothing is fetched until `enabled` (the home page turns it on when the
 * section nears the screen), so home visitors who never scroll there cost nothing.
 */
export function useHappeningNow(enabled = true) {
  const [state, setState] = useState<HappeningNowState>({
    events: null,
    failed: false,
    loaded: false,
  })

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    let failing = false
    let inFlight = false
    let timer: number | undefined

    const schedule = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(
        tick,
        failing ? HAPPENING_NOW_ERROR_RETRY_MS : HAPPENING_NOW_REFRESH_MS,
      )
    }

    const load = () => {
      if (inFlight) return
      inFlight = true
      void fetchHappeningNow().then((response) => {
        inFlight = false
        if (cancelled) return
        const ok = response.success && response.data !== null
        failing = !ok
        setState((previous) =>
          ok
            ? { events: response.data, failed: false, loaded: true }
            : { ...previous, failed: true, loaded: true },
        )
        schedule()
      })
    }

    // A hidden tab skips its turn but keeps the timer going.
    function tick() {
      if (document.hidden) schedule()
      else load()
    }

    const recover = () => {
      if (failing && !document.hidden) load()
    }

    load()
    window.addEventListener('online', recover)
    document.addEventListener('visibilitychange', recover)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      window.removeEventListener('online', recover)
      document.removeEventListener('visibilitychange', recover)
    }
  }, [enabled])

  return { ...state, loading: !state.loaded }
}
