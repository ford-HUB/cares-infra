import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

/** Whether the browser says this device has a network; follows changes live. */
export function useDeviceOnline(): boolean {
  return useSyncExternalStore(subscribe, () => navigator.onLine, () => true)
}
