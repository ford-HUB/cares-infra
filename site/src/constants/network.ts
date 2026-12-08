/** Shown whenever a request gets no answer: offline, DNS failure, server down, or timeout. */
export const NETWORK_ERROR_MESSAGE = 'Please check your internet connection.'

export const NETWORK_NOTICE_TITLE = 'No connection'

/** Sign-in notice when the device has a network but the server ping gets no answer. */
export const SERVER_DOWN_TITLE = 'Server unavailable'
export const SERVER_DOWN_MESSAGE =
  'The server is currently down. Please wait and try again in a few minutes.'

/** Unauthenticated liveness route; sits outside `/api/v1`. */
export const HEALTH_PATH = '/api/health'

export const PING_TIMEOUT_MS = 5000

/** While the sign-in notice is up, the server is pinged this often so it clears by itself. */
export const SERVER_RECHECK_INTERVAL_MS = 10_000
