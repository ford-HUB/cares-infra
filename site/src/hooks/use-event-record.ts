import { useEffect, useState } from 'react'
import { fetchEventRecord } from '../services/event-service'
import type { EventRecord } from '../types/event'

export type EventRecordState =
  | { phase: 'idle' }
  | { phase: 'loading' }
  | { phase: 'error'; message: string }
  | { phase: 'ready'; record: EventRecord }

/** Loads only when `enabled` (completed events); others have no final record yet. */
export function useEventRecord(eventId: number, enabled: boolean): EventRecordState {
  const [loaded, setLoaded] = useState<{ eventId: number; state: EventRecordState } | null>(null)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    void fetchEventRecord(eventId).then((result) => {
      if (cancelled) return
      setLoaded({
        eventId,
        state: result.success
          ? { phase: 'ready', record: result.data }
          : { phase: 'error', message: result.message ?? 'Unable to load the event record' },
      })
    })
    return () => {
      cancelled = true
    }
  }, [eventId, enabled])

  if (!enabled) return { phase: 'idle' }
  if (loaded?.eventId !== eventId) return { phase: 'loading' }
  return loaded.state
}
