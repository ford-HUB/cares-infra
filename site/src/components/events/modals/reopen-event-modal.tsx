import type { EventRegisteredCounts } from '../../../types/event'

interface ReopenEventModalProps {
  isOpen: boolean
  eventName: string
  /** Who will be notified and emailed; null while loading or if it could not be read. */
  counts: EventRegisteredCounts | null
  onClose: () => void
  onConfirm: () => void
  loading?: boolean
}

/** Re-opening tells everyone already registered, so the operator confirms it first. */
export function ReopenEventModal({
  isOpen,
  eventName,
  counts,
  onClose,
  onConfirm,
  loading,
}: ReopenEventModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reopen-event-title"
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg"
      >
        <h3 id="reopen-event-title" className="text-lg font-semibold text-gray-900">
          Re-open Event
        </h3>
        <p className="mt-2 text-sm text-gray-600">
          Re-open <strong>{eventName}</strong>? It goes back on the calendar with its current
          schedule.
        </p>
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {counts && counts.volunteers + counts.beneficiaries === 0 ? (
            <>Nobody is registered yet, so no one will be notified.</>
          ) : (
            <>
              Everyone already registered{counts ? ` (${registeredLabel(counts)})` : ''} will get a
              notice that the event is re-opened and an email with the schedule.
            </>
          )}
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
          >
            Keep cancelled
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="rounded-lg bg-[var(--cares-primary)] px-4 py-2 text-white hover:opacity-90 disabled:opacity-50"
          >
            Re-open event
          </button>
        </div>
      </div>
    </div>
  )
}

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`

/** e.g. "1 volunteer, 2 beneficiaries", leaving out a group with nobody in it. */
function registeredLabel(counts: EventRegisteredCounts): string {
  const parts = []
  if (counts.volunteers > 0) parts.push(plural(counts.volunteers, 'volunteer'))
  if (counts.beneficiaries > 0) {
    parts.push(`${counts.beneficiaries} ${counts.beneficiaries === 1 ? 'beneficiary' : 'beneficiaries'}`)
  }
  return parts.join(', ')
}
