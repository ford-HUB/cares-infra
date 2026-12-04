export const SESSION_KEY = 'cares-admin-session'
export const TOKEN_KEY = 'cares-admin-token'

/** Fired by the API client when the server refuses a previously accepted token; auth store signs out. */
export const SESSION_ENDED_EVENT = 'cares:session-ended'

/** Payload of `SESSION_ENDED_EVENT`; `hadToken` tells a dead session apart from a never-signed-in visit. */
export interface SessionEndedDetail {
  message?: string
  hadToken: boolean
}

/** Login-screen notice copy; the server's reason (idle, max length, revoked) is the body when present. */
export const SESSION_ENDED_NOTICE_TITLE = 'You were signed out'
export const SESSION_ENDED_FALLBACK_MESSAGE = 'Your session has ended — please sign in again.'
