import { ServerOff, WifiOff } from 'lucide-react'
import {
  NETWORK_ERROR_MESSAGE,
  NETWORK_NOTICE_TITLE,
  SERVER_DOWN_MESSAGE,
  SERVER_DOWN_TITLE,
} from '../../../constants/network'
import { useDeviceOnline } from '../../../hooks/use-device-online'

/**
 * Shown on the sign-in screen when the server ping gets no answer. A device
 * with no network is told to check its connection; otherwise it is the server.
 * There is no Retry: the sign-in rechecks the server on its own until it answers.
 */
export function ConnectionNotice() {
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
    </div>
  )
}
