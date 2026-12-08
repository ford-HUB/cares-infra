import { RefreshCw, ServerOff, WifiOff } from 'lucide-react'
import {
  NETWORK_ERROR_MESSAGE,
  NETWORK_NOTICE_TITLE,
  SERVER_DOWN_MESSAGE,
  SERVER_DOWN_TITLE,
} from '../../../constants/network'
import { useDeviceOnline } from '../../../hooks/use-device-online'

interface ConnectionNoticeProps {
  onRetry: () => void
}

/**
 * Shown on the sign-in screen when the server ping gets no answer. A device
 * with no network is told to check its connection; otherwise it is the server.
 */
export function ConnectionNotice({ onRetry }: ConnectionNoticeProps) {
  const deviceOnline = useDeviceOnline()
  const Icon = deviceOnline ? ServerOff : WifiOff

  return (
    <div
      role="alert"
      className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5"
    >
      <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-red-900">
          {deviceOnline ? SERVER_DOWN_TITLE : NETWORK_NOTICE_TITLE}
        </p>
        <p className="mt-0.5 text-[13px] leading-snug text-red-800">
          {deviceOnline ? SERVER_DOWN_MESSAGE : NETWORK_ERROR_MESSAGE}
        </p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="-mt-0.5 -mr-1 inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:outline-none"
      >
        <RefreshCw aria-hidden className="h-3.5 w-3.5" />
        Retry
      </button>
    </div>
  )
}
