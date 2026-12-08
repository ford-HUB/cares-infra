import axios, { isAxiosError, type AxiosError } from 'axios'
import {
  SESSION_ENDED_EVENT,
  SESSION_KEY,
  TOKEN_KEY,
  type SessionEndedDetail,
} from '../constants/session'
import type { BackendError } from '../types/auth'
import type { ApiResponse } from '../types/portal-roles'
import { API_BASE_URL } from '../config/api-config'
import { HEALTH_PATH, NETWORK_ERROR_MESSAGE, PING_TIMEOUT_MS } from '../constants/network'

const baseURL = API_BASE_URL

export const apiClient = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type']
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    // Rewritten here so every caller (parseApiError or a bare `error.message`) shows the same line.
    if (isAxiosError(error) && isNetworkFailure(error)) {
      error.message = NETWORK_ERROR_MESSAGE
    }
    if (isAxiosError<BackendError>(error) && isRevokedSession(error)) {
      // Token is dead server-side (`SessionGuard`); auth store redirects to login.
      sessionStorage.removeItem(SESSION_KEY)
      sessionStorage.removeItem(TOKEN_KEY)
      window.dispatchEvent(
        new CustomEvent<SessionEndedDetail>(SESSION_ENDED_EVENT, {
          detail: {
            message: error.response?.data?.message,
            hadToken: Boolean(error.config?.headers?.Authorization),
          },
        }),
      )
    }
    return Promise.reject(error)
  },
)

/** Endpoints whose 401 is not a session ending: wrong password, or a sign-out the user asked for. */
const SESSION_EXEMPT_PATHS = ['/auth/admin/login', '/auth/admin/logout']

/** Any 401 except the exempt paths; a bare request from a signed-in tab means the token was lost. */
function isRevokedSession(error: AxiosError<BackendError>): boolean {
  if (error.response?.status !== 401) return false
  const url = error.config?.url ?? ''
  return !SESSION_EXEMPT_PATHS.some((path) => url.includes(path))
}

/** No response at all (offline, DNS, server down, timeout); a user abort is not one. */
export function isNetworkFailure(error: unknown): boolean {
  return isAxiosError(error) && !error.response && error.code !== 'ERR_CANCELED'
}

/** A proxy in front of the app (Railway's edge) answers these when the app itself is down. */
const GATEWAY_DOWN_STATUSES = new Set([502, 503, 504])

/**
 * Liveness ping against `/api/health`; false when the server cannot be reached,
 * including when only its proxy answers, with a 502/503/504.
 */
export async function pingServer(): Promise<boolean> {
  try {
    await apiClient.get(HEALTH_PATH, { timeout: PING_TIMEOUT_MS })
    return true
  } catch (error) {
    if (isAxiosError(error) && GATEWAY_DOWN_STATUSES.has(error.response?.status ?? 0)) return false
    return !isNetworkFailure(error)
  }
}

/** Server refused the credentials, as opposed to not answering. */
export function isAuthFailure(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 401
}

export function parseApiError(error: unknown): string {
  if (isAxiosError<BackendError>(error)) {
    if (isNetworkFailure(error)) return NETWORK_ERROR_MESSAGE
    return error.response?.data?.message ?? error.message ?? 'Request failed'
  }
  if (error instanceof Error) {
    return error.message
  }
  return 'Request failed'
}

export function toApiResponse<T>(
  data: T | undefined,
  message?: string,
): ApiResponse<T> {
  if (data === undefined) {
    return { success: false, message: message ?? 'No data returned', data: null }
  }
  return { success: true, data, message }
}
