import { useCallback, useEffect, useRef, useState } from 'react'
import { SERVER_RECHECK_INTERVAL_MS } from '../constants/network'
import { pingServer } from '../services/api-client'

/**
 * Pings the API on mount and whenever the browser reports a network change.
 * While the server is unreachable it pings again every
 * `SERVER_RECHECK_INTERVAL_MS`, so the sign-in notice clears by itself once the
 * server is back. `reachable` is null until the first ping answers.
 */
export function useServerReachability() {
  const [reachable, setReachable] = useState<boolean | null>(() => (navigator.onLine ? null : false))
  const mounted = useRef(true)
  const inFlight = useRef<Promise<boolean> | null>(null)

  // One ping at a time: a slow answer must not be overtaken by an older one.
  const recheck = useCallback((): Promise<boolean> => {
    inFlight.current ??= pingServer().then((ok) => {
      inFlight.current = null
      if (mounted.current) setReachable(ok)
      return ok
    })
    return inFlight.current
  }, [])

  useEffect(() => {
    mounted.current = true
    // Offline browsers fail the ping at once, so no separate `navigator.onLine` branch.
    void recheck()
    const onOffline = () => setReachable(false)
    const onOnline = () => void recheck()
    window.addEventListener('offline', onOffline)
    window.addEventListener('online', onOnline)
    return () => {
      mounted.current = false
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('online', onOnline)
    }
  }, [recheck])

  useEffect(() => {
    if (reachable !== false) return
    const timer = window.setInterval(() => {
      // A background tab has nobody reading the notice; it rechecks when shown.
      if (!document.hidden) void recheck()
    }, SERVER_RECHECK_INTERVAL_MS)
    const onVisible = () => {
      if (!document.hidden) void recheck()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [reachable, recheck])

  return { reachable, recheck }
}
