import type { EventOrganizersState } from '../../../hooks/use-event-organizers'
import type { EventOrganizer } from '../../../types/event'

/** The list while in edit state; nothing reaches the server until it is saved. */
export type OrganizerDraft = EventOrganizer[]

type DraftResult = { draft: OrganizerDraft } | { error: string }
type CommitResult = { success: true } | { success: false; message: string }

const NEW_ID_PREFIX = 'new:'
let nextNewId = 0

const newId = () => `${NEW_ID_PREFIX}${++nextNewId}`
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name)
const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** Added in this edit and not saved yet. */
export const isNewOrganizerId = (id: string) => id.startsWith(NEW_ID_PREFIX)

const allIds = (list: OrganizerDraft) =>
  list.flatMap((parent) => [parent.organizer_id, ...parent.children.map((c) => c.organizer_id)])

export function startDraft(list: EventOrganizer[]): OrganizerDraft {
  return list.map((parent) => ({ ...parent, children: parent.children.map((c) => ({ ...c })) }))
}

/** Entries are only added or removed, so comparing the ids is enough. */
export function hasDraftChanges(saved: EventOrganizer[], draft: OrganizerDraft): boolean {
  const key = (list: OrganizerDraft) => allIds(list).sort().join('|')
  return key(saved) !== key(draft)
}

/** Same duplicate rule and wording as the server. */
export function addToDraft(draft: OrganizerDraft, name: string, parentId?: string): DraftResult {
  const trimmed = name.trim()
  if (!parentId) {
    if (draft.some((parent) => sameName(parent.name, trimmed))) {
      return { error: `"${trimmed}" is already in the organizer list` }
    }
    const added = { organizer_id: newId(), name: trimmed, parent_id: null, children: [] }
    return { draft: [...draft, added].sort(byName) }
  }

  const parent = draft.find((p) => p.organizer_id === parentId)
  if (!parent) return { error: 'That organizer is no longer listed' }
  if (parent.children.some((child) => sameName(child.name, trimmed))) {
    return { error: `"${trimmed}" is already listed under ${parent.name}` }
  }
  return {
    draft: draft.map((p) =>
      p.organizer_id === parentId
        ? { ...p, children: [...p.children, { organizer_id: newId(), name: trimmed }].sort(byName) }
        : p,
    ),
  }
}

/** Removing a parent takes its sub items with it, as on the server. */
export function removeFromDraft(draft: OrganizerDraft, organizerId: string): OrganizerDraft {
  return draft
    .filter((parent) => parent.organizer_id !== organizerId)
    .map((parent) => ({
      ...parent,
      children: parent.children.filter((child) => child.organizer_id !== organizerId),
    }))
}

/**
 * Removals go first so a name removed and added back in one edit doesn't clash; a new
 * parent is created before its sub items. Stops at the first failure.
 */
export async function commitDraft(
  saved: EventOrganizer[],
  draft: OrganizerDraft,
  list: Pick<EventOrganizersState, 'add' | 'remove'>,
): Promise<CommitResult> {
  const kept = new Set(allIds(draft))

  for (const parent of saved) {
    const removed = kept.has(parent.organizer_id)
      ? parent.children.filter((child) => !kept.has(child.organizer_id)).map((c) => c.organizer_id)
      : [parent.organizer_id]
    for (const organizerId of removed) {
      const result = await list.remove(organizerId)
      if (!result.success) return result
    }
  }

  for (const parent of draft) {
    let parentId = parent.organizer_id
    if (isNewOrganizerId(parentId)) {
      const result = await list.add(parent.name)
      if (!result.success) return result
      parentId = result.organizerId
    }
    for (const child of parent.children) {
      if (!isNewOrganizerId(child.organizer_id)) continue
      const result = await list.add(child.name, parentId)
      if (!result.success) return result
    }
  }

  return { success: true }
}
