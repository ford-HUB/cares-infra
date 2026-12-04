import { Clock, X } from 'lucide-react'
import { SESSION_ENDED_NOTICE_TITLE } from '../../../constants/session'

interface SessionEndedNoticeProps {
  message: string
  onDismiss: () => void
}

/** Shown on the sign-in screen after the server ended the session (idle, max length, revoked). */
export function SessionEndedNotice({ message, onDismiss }: SessionEndedNoticeProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-4 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5"
    >
      <Clock aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-amber-900">{SESSION_ENDED_NOTICE_TITLE}</p>
        <p className="mt-0.5 text-[13px] leading-snug text-amber-800">{message}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notice"
        className="-mt-0.5 -mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-amber-700 transition-colors hover:bg-amber-100 focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:outline-none"
      >
        <X aria-hidden className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
