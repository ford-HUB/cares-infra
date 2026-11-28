/**
 * Unsent form values kept in localStorage so an accidental dialog close loses nothing.
 * Every call swallows storage errors: a draft is a convenience, never a guarantee.
 */
export function loadFormDraft<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

export function saveFormDraft(key: string, serialized: string) {
  try {
    localStorage.setItem(key, serialized)
  } catch {
    // Storage full or blocked.
  }
}

export function clearFormDraft(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    // Storage blocked.
  }
}
