import { useCallback, useEffect, useState } from 'react'
import { pingServer } from '../services/api-client'

/**
 * Pings the API on mount and whenever the browser reports a network change.
 * `reachable` is null until the first ping answers.
 */
export function useServerReachability() {
  const [reachable, setReachable] = useState<boolean | null>(() => (navigator.onLine ? null : false))

  const recheck = useCallback(async () => {
    const ok = await pingServer()
    setReachable(ok)
    return ok
  }, [])

  useEffect(() => {
    let active = true
    // Offline browsers fail the ping at once, so no separate `navigator.onLine` branch.
    const ping = () =>
      pingServer().then((ok) => {
        if (active) setReachable(ok)
      })
    void ping()
    const onOffline = () => setReachable(false)
    const onOnline = () => void ping()
    window.addEventListener('offline', onOffline)
    window.addEventListener('online', onOnline)
    return () => {
      active = false
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('online', onOnline)
    }
  }, [])

  return { reachable, recheck }
}
