import { Ban, Edit2, Eye, Lock, RotateCcw, Trash2 } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { hasEventEnded, isEventCompleted, isInHousekeeping } from '../../../constants/event'
import type { SessionSuspension } from '../../../types/access-control'
import type { EventTableRow } from '../../../types/event'
import { LockedMenuItem } from '../../portal/ui/locked-action'

interface EventActionsMenuProps {
  event: EventTableRow
  anchor: DOMRect
  onClose: () => void
  onView: (event: EventTableRow) => void
  /** Write handlers are optional; ones the account lacks are left out of the menu. */
  onEdit?: (event: EventTableRow) => void
  onCancel?: (event: EventTableRow) => void
  /** Cancelled events only; the caller confirms before anything is sent. */
  onReopen?: (event: EventTableRow) => void
  onDelete?: (event: EventTableRow) => void
  /** Suspended rights keep their entries, locked and red. */
  updateSuspension?: SessionSuspension
  deleteSuspension?: SessionSuspension
}

const MENU_WIDTH_PX = 200
const MENU_GAP_PX = 6
/** Only used to decide whether to open upward. */
const MENU_ESTIMATED_HEIGHT_PX = 180

/** Fixed-positioned against the trigger so the table's scroll container can't clip it; flips up when needed. */
export function EventActionsMenu({
  event,
  anchor,
  onClose,
  onView,
  onEdit,
  onCancel,
  onReopen,
  onDelete,
  updateSuspension,
  deleteSuspension,
}: EventActionsMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null)

  useLayoutEffect(() => {
    const height = menuRef.current?.offsetHeight ?? MENU_ESTIMATED_HEIGHT_PX
    const openUpward =
      anchor.bottom + MENU_GAP_PX + height > window.innerHeight && anchor.top > height

    setPosition({
      top: openUpward
        ? Math.max(MENU_GAP_PX, anchor.top - MENU_GAP_PX - height)
        : anchor.bottom + MENU_GAP_PX,
      left: Math.min(
        Math.max(MENU_GAP_PX, anchor.right - MENU_WIDTH_PX),
        window.innerWidth - MENU_WIDTH_PX - MENU_GAP_PX,
      ),
    })
  }, [anchor])

  useEffect(() => {
    if (!position) return
    menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus()
  }, [position])

  useEffect(() => {
    const onPointerDown = (pointerEvent: MouseEvent) => {
      const target = pointerEvent.target as HTMLElement
      if (menuRef.current?.contains(target)) return
      // The trigger toggles the menu itself; closing here first would reopen it.
      if (target.closest('[data-event-actions-trigger]')) return
      onClose()
    }
    document.addEventListener('mousedown', onPointerDown)
    window.addEventListener('resize', onClose)
    // Capture phase so a scroll in any ancestor container dismisses the menu.
    window.addEventListener('scroll', onClose, true)

    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('resize', onClose)
      window.removeEventListener('scroll', onClose, true)
    }
  }, [onClose])

  const onKeyDown = (keyEvent: React.KeyboardEvent<HTMLDivElement>) => {
    if (keyEvent.key === 'Escape') {
      keyEvent.stopPropagation()
      onClose()
      return
    }
    if (keyEvent.key !== 'ArrowDown' && keyEvent.key !== 'ArrowUp') return

    keyEvent.preventDefault()
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [],
    )
    if (items.length === 0) return
    const current = items.indexOf(document.activeElement as HTMLButtonElement)
    const step = keyEvent.key === 'ArrowDown' ? 1 : -1
    items[(current + step + items.length) % items.length].focus()
  }

  // Completed and housekept events are read-only: no edit, no cancel. A cancelled one is
  // read-only until re-opened, since saving it would otherwise quietly put it back on.
  const completed = isEventCompleted(event.rawEvent)
  const housekept = isInHousekeeping(event.rawEvent)
  const cancelled = event.status === 'Cancelled'
  const locked = completed || housekept || cancelled
  const lockedNote = housekept
    ? 'Housekeeping · read-only'
    : cancelled
      ? 'Cancelled · re-open to edit'
      : 'Completed · read-only'
  const lockedReason = housekept
    ? 'Events in housekeeping can no longer be edited'
    : cancelled
      ? 'Re-open the event before editing it'
      : 'Completed events can no longer be edited'
  const canReopen = cancelled && !housekept
  const ended = hasEventEnded(event.rawEvent)

  const run = (action: (event: EventTableRow) => void) => () => {
    onClose()
    action(event)
  }

  const itemClass =
    'flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] text-gray-700 outline-none hover:bg-gray-50 focus-visible:bg-gray-50'

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={`Actions for ${event.title}`}
      onKeyDown={onKeyDown}
      onClick={(clickEvent) => clickEvent.stopPropagation()}
      style={{
        top: position?.top ?? 0,
        left: position?.left ?? 0,
        width: MENU_WIDTH_PX,
        visibility: position ? 'visible' : 'hidden',
      }}
      className="fixed z-50 overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
    >
      <p className="truncate px-3 pt-1 pb-1.5 text-[11px] font-semibold tracking-wider text-gray-400 uppercase">
        {event.title}
      </p>

      <button type="button" role="menuitem" className={itemClass} onClick={run(onView)}>
        <Eye className="h-4 w-4 text-gray-400" />
        View details
      </button>

      {locked && (onEdit || updateSuspension) ? (
        <button
          type="button"
          role="menuitem"
          disabled
          aria-disabled="true"
          title={lockedReason}
          className={`${itemClass} cursor-not-allowed text-gray-400 hover:bg-transparent`}
        >
          <Lock className="h-4 w-4" />
          <span className="flex flex-col">
            Edit event
            <span className="text-[11px] text-gray-400">{lockedNote}</span>
          </span>
        </button>
      ) : updateSuspension ? (
        <LockedMenuItem suspension={updateSuspension} icon={Edit2} label="Edit event" />
      ) : (
        onEdit && (
          <button
            type="button"
            role="menuitem"
            className={itemClass}
            onClick={run(onEdit)}
          >
            <Edit2 className="h-4 w-4 text-gray-400" />
            Edit event
          </button>
        )
      )}

      {canReopen && updateSuspension && (
        <LockedMenuItem suspension={updateSuspension} icon={RotateCcw} label="Re-open event" />
      )}

      {canReopen && !updateSuspension && onReopen && (
        <button
          type="button"
          role="menuitem"
          disabled={ended}
          aria-disabled={ended}
          title={ended ? 'This event has already ended' : undefined}
          className={
            ended
              ? `${itemClass} cursor-not-allowed text-gray-400 hover:bg-transparent`
              : `${itemClass} text-[var(--cares-primary)] hover:bg-[var(--cares-primary)]/5 focus-visible:bg-[var(--cares-primary)]/5`
          }
          onClick={ended ? undefined : run(onReopen)}
        >
          <RotateCcw className="h-4 w-4" />
          <span className="flex flex-col">
            Re-open event
            {ended && <span className="text-[11px] text-gray-400">Already ended</span>}
          </span>
        </button>
      )}

      {updateSuspension && !completed && event.status !== 'Cancelled' && (
        <LockedMenuItem suspension={updateSuspension} icon={Ban} label="Cancel event" />
      )}

      {!updateSuspension && onCancel && !completed && event.status !== 'Cancelled' && (
        <button
          type="button"
          role="menuitem"
          className={`${itemClass} text-amber-700 hover:bg-amber-50 focus-visible:bg-amber-50`}
          onClick={run(onCancel)}
        >
          <Ban className="h-4 w-4" />
          Cancel event
        </button>
      )}

      {deleteSuspension && (
        <>
          <div className="my-1 border-t border-gray-100" />
          <LockedMenuItem
            suspension={deleteSuspension}
            icon={Trash2}
            label="Delete event"
          />
        </>
      )}

      {!deleteSuspension && onDelete && (
        <>
          <div className="my-1 border-t border-gray-100" />

          <button
            type="button"
            role="menuitem"
            className={`${itemClass} text-red-600 hover:bg-red-50 focus-visible:bg-red-50`}
            onClick={run(onDelete)}
          >
            <Trash2 className="h-4 w-4" />
            Delete event
          </button>
        </>
      )}
    </div>
  )
}
