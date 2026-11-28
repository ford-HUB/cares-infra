import { useEffect, useState } from 'react'
import { clearFormDraft, loadFormDraft, saveFormDraft } from '../utils/form-draft'

/**
 * The values a dialog should open with: the stored draft if there is one, else `baseline`.
 * Read once per mount, so the dialog must be remounted (via `key`) per record.
 */
export function useRestoredFormDraft<T>(key: string | null, baseline: T): T {
  const [initial] = useState(() => (key ? loadFormDraft<T>(key) : null) ?? baseline)
  return initial
}

/**
 * Mirrors `values` into localStorage while they differ from `baseline`. An untouched form
 * leaves no draft, so editing a record never shadows newer server data.
 */
export function usePersistFormDraft<T>(key: string | null, values: T, baseline: T) {
  const serialized = JSON.stringify(values)
  const untouched = serialized === JSON.stringify(baseline)

  useEffect(() => {
    if (!key) return
    if (untouched) clearFormDraft(key)
    else saveFormDraft(key, serialized)
  }, [key, serialized, untouched])
}
