import { useCallback, useEffect, useState } from 'react'
import {
  addEventOrganizer,
  listEventOrganizers,
  removeEventOrganizer,
} from '../services/event-service'
import type { EventOrganizer } from '../types/event'

type ChangeResult = { success: true } | { success: false; message: string }

/** Carries the new id so a sub item can be added under a parent created in the same save. */
export type AddResult = { success: true; organizerId: string } | { success: false; message: string }

export interface EventOrganizersState {
  organizers: EventOrganizer[]
  loading: boolean
  error: string | null
  add: (name: string, parentId?: string) => Promise<AddResult>
  remove: (organizerId: string) => Promise<ChangeResult>
}

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name)

/** Pick list for the event form; changes apply locally once the server accepts them. */
export function useEventOrganizers(): EventOrganizersState {
  const [organizers, setOrganizers] = useState<EventOrganizer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void listEventOrganizers().then((result) => {
      if (cancelled) return
      setOrganizers(result.data)
      setError(result.success ? null : (result.message ?? 'Unable to load organizers'))
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const add = useCallback(async (name: string, parentId?: string): Promise<AddResult> => {
    const result = await addEventOrganizer(name, parentId)
    if (!result.success || !result.data) {
      return { success: false, message: result.message ?? 'Unable to add the organizer' }
    }
    const created = result.data
    setOrganizers((current) =>
      parentId
        ? current.map((parent) =>
            parent.organizer_id === parentId
              ? {
                  ...parent,
                  children: [
                    ...parent.children,
                    { organizer_id: created.organizer_id, name: created.name },
                  ].sort(byName),
                }
              : parent,
          )
        : [...current, created].sort(byName),
    )
    return { success: true, organizerId: created.organizer_id }
  }, [])

  const remove = useCallback(async (organizerId: string): Promise<ChangeResult> => {
    const result = await removeEventOrganizer(organizerId)
    if (!result.success) {
      return { success: false, message: result.message ?? 'Unable to remove the organizer' }
    }
    setOrganizers((current) =>
      current
        .filter((parent) => parent.organizer_id !== organizerId)
        .map((parent) => ({
          ...parent,
          children: parent.children.filter((child) => child.organizer_id !== organizerId),
        })),
    )
    return { success: true }
  }, [])

  return { organizers, loading, error, add, remove }
}
