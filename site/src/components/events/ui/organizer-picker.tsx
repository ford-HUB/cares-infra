import { Check, ChevronDown, ChevronRight, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { Skeleton } from '@/components/ui/skeleton'
import { ORGANIZER_NAME_MAX, organizerLabel } from '../../../constants/event'
import type { EventOrganizersState } from '../../../hooks/use-event-organizers'
import {
  addToDraft,
  commitDraft,
  hasDraftChanges,
  isNewOrganizerId,
  removeFromDraft,
  startDraft,
  type OrganizerDraft,
} from './organizer-draft'

interface OrganizerPickerProps {
  /** Field label; the edit control sits on the same row. */
  label: string
  value: string
  onChange: (value: string) => void
  hasError: boolean
  /** May edit the list (pencil on the label row); others can only pick. */
  canManage: boolean
  list: EventOrganizersState
}

/**
 * Dropdown of organizers; a parent may open into its own list of sub items. Pick-only
 * until a manager taps the pencil; edits stay local until Save, and Cancel drops them.
 */
export function OrganizerPicker({ label, value, onChange, hasError, canManage, list }: OrganizerPickerProps) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<OrganizerDraft | null>(null)
  const [saving, setSaving] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const { organizers, loading, error } = list

  const editing = draft !== null

  // The pick list behaves like a select menu: a click outside or Escape closes it.
  useEffect(() => {
    if (!open || editing) return
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, editing])
  const shown = draft ?? organizers
  const changed = draft !== null && hasDraftChanges(organizers, draft)

  const labels = organizers.flatMap((parent) => [
    parent.name,
    ...parent.children.map((child) => organizerLabel(parent.name, child.name)),
  ])
  const notListed = value !== '' && !loading && !labels.includes(value)

  const labelRow = (action?: React.ReactNode) => (
    <div className="mb-1 flex h-5 items-center justify-between gap-2">
      <label className="block text-sm font-medium text-gray-700">{label}</label>
      {action}
    </div>
  )

  // Without the list the event could not be saved at all, so typing stays possible.
  if (!loading && error) {
    return (
      <div>
        {labelRow()}
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Type the organizer"
          className={`w-full rounded-lg border p-2 focus:outline-none focus:ring-2 focus:ring-[var(--cares-primary)] ${
            hasError ? 'border-red-500' : 'border-gray-300'
          }`}
        />
        <p className="mt-1 text-xs text-gray-500">Organizer list unavailable · type the name instead</p>
      </div>
    )
  }

  const startEditing = () => {
    setDraft(startDraft(organizers))
    setOpen(true)
  }

  const save = async () => {
    if (!draft || saving) return
    setSaving(true)
    const result = await commitDraft(organizers, draft, list)
    setSaving(false)
    setDraft(null)
    if (result.success) toast.success('Organizer list saved')
    else toast.error(result.message)
  }

  const addEntry = (name: string, parentId?: string): boolean => {
    if (!draft) return false
    const result = addToDraft(draft, name, parentId)
    if ('error' in result) {
      toast.error(result.error)
      return false
    }
    setDraft(result.draft)
    return true
  }

  const removeEntry = (organizerId: string) => {
    if (draft) setDraft(removeFromDraft(draft, organizerId))
  }

  const pick = (picked: string) => {
    onChange(picked)
    setOpen(false)
  }

  const editAction = !canManage || loading ? undefined : editing ? (
    <span className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => setDraft(null)}
        disabled={saving}
        className="text-xs text-gray-600 hover:underline disabled:opacity-50"
      >
        Cancel
      </button>
      {changed && (
        <button
          type="button"
          onClick={() => void save()}
          disabled={saving}
          aria-busy={saving}
          className="inline-flex items-center gap-1 rounded-md bg-[var(--cares-primary)] px-2 py-0.5 text-xs font-medium text-white disabled:opacity-60"
        >
          {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
          Save
        </button>
      )}
    </span>
  ) : (
    <button
      type="button"
      aria-label="Edit organizer list"
      title="Edit list"
      onClick={startEditing}
      className="rounded-md p-0.5 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
    >
      <Pencil className="size-4" />
    </button>
  )

  return (
    <div ref={containerRef} className="relative">
      {labelRow(editAction)}
      <button
        type="button"
        aria-expanded={open}
        aria-disabled={editing}
        // The panel stays open while editing; Save or Cancel ends it.
        onClick={() => !editing && setOpen((v) => !v)}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border p-2 text-left focus:outline-none focus:ring-2 focus:ring-[var(--cares-primary)] ${
          hasError ? 'border-red-500' : 'border-gray-300'
        } ${editing ? 'cursor-default bg-gray-50' : ''}`}
      >
        <span className={`truncate ${value ? 'text-gray-900' : 'text-gray-400'}`}>
          {value || 'Select organizer'}
        </span>
        <ChevronDown className={`size-4 shrink-0 text-gray-500 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {/* Edit state only, and outside the dropdown so the list itself stays a pick list. */}
      {editing && (
        <div className="mt-2">
          <AddInput placeholder="Add organizer" disabled={saving} onAdd={(name) => addEntry(name)} />
          <p className="mt-1 text-xs text-gray-500">
            Editing the list · Save applies the changes, Cancel discards them
          </p>
        </div>
      )}

      {open && (
        // Picking: a menu over the form, attached to the field. Editing: in the flow, under the add row.
        <div
          className={`rounded-lg border border-gray-200 bg-white ${
            editing ? 'mt-1 shadow-sm' : 'absolute inset-x-0 top-full z-20 mt-1 shadow-lg'
          }`}
        >
          <ul className="max-h-72 overflow-y-auto py-1" role="listbox" aria-label="Organizers">
            {loading &&
              [0, 1, 2].map((i) => (
                <li key={i} className="px-3 py-2">
                  <Skeleton className="h-4 w-3/4" />
                </li>
              ))}
            {!loading && shown.length === 0 && (
              <li className="px-3 py-2 text-sm text-gray-500">
                No organizers yet.
                {editing ? ' Add one above.' : canManage ? ' Use the pencil to add one.' : ''}
              </li>
            )}
            {/* An older event's organizer is kept as the selected option, not dropped. */}
            {notListed && !editing && (
              <li>
                <Row
                  label={value}
                  note="kept as saved"
                  selected
                  isNew={false}
                  onPick={() => setOpen(false)}
                />
              </li>
            )}
            {shown.map((parent) => {
              const canExpand = parent.children.length > 0 || editing
              const isOpen = canExpand && expanded === parent.organizer_id
              return (
                <li key={parent.organizer_id}>
                  <Row
                    label={parent.name}
                    selected={value === parent.name}
                    isNew={isNewOrganizerId(parent.organizer_id)}
                    onPick={editing ? undefined : () => pick(parent.name)}
                    count={parent.children.length}
                    toggle={
                      canExpand
                        ? {
                            open: isOpen,
                            onToggle: () => setExpanded(isOpen ? null : parent.organizer_id),
                          }
                        : undefined
                    }
                    onRemove={editing && !saving ? () => removeEntry(parent.organizer_id) : undefined}
                  />
                  {isOpen && (
                    <ul className="ml-6 border-l border-gray-100">
                      {parent.children.map((child) => {
                        const childLabel = organizerLabel(parent.name, child.name)
                        return (
                          <li key={child.organizer_id}>
                            <Row
                              label={child.name}
                              selected={value === childLabel}
                              isNew={isNewOrganizerId(child.organizer_id)}
                              onPick={editing ? undefined : () => pick(childLabel)}
                              onRemove={
                                editing && !saving ? () => removeEntry(child.organizer_id) : undefined
                              }
                            />
                          </li>
                        )
                      })}
                      {editing && (
                        <li className="px-3 py-1.5">
                          <AddInput
                            placeholder={`Add under ${parent.name}`}
                            disabled={saving}
                            onAdd={(name) => addEntry(name, parent.organizer_id)}
                          />
                        </li>
                      )}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}

interface RowProps {
  label: string
  /** Small grey hint after the name. */
  note?: string
  selected: boolean
  isNew: boolean
  /** Absent while editing: rows are only picked from the plain list. */
  onPick?: () => void
  count?: number
  toggle?: { open: boolean; onToggle: () => void }
  onRemove?: () => void
}

function Row({ label, note, selected, isNew, onPick, count, toggle, onRemove }: RowProps) {
  const content = (
    <>
      <span className="truncate">{label}</span>
      {note && <span className="shrink-0 text-xs text-gray-400">{note}</span>}
      {isNew && <span className="shrink-0 rounded bg-green-50 px-1 text-[11px] text-green-700">new</span>}
      {count ? <span className="shrink-0 text-xs text-gray-400">{count}</span> : null}
      {selected && <Check className="ml-auto size-4 shrink-0 text-[var(--cares-primary)]" />}
    </>
  )
  const contentClass = 'flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left text-sm text-gray-800'

  return (
    <div
      className={`flex items-center gap-1 px-1 ${
        selected ? 'bg-[var(--cares-primary)]/10' : onPick ? 'hover:bg-gray-50' : ''
      }`}
    >
      {toggle ? (
        <button
          type="button"
          aria-label={toggle.open ? `Hide sub items of ${label}` : `Show sub items of ${label}`}
          aria-expanded={toggle.open}
          onClick={toggle.onToggle}
          className="rounded p-1 text-gray-500 hover:bg-gray-100"
        >
          <ChevronRight className={`size-4 transition ${toggle.open ? 'rotate-90' : ''}`} />
        </button>
      ) : (
        <span className="w-6" />
      )}
      {onPick ? (
        <button type="button" role="option" aria-selected={selected} onClick={onPick} className={contentClass}>
          {content}
        </button>
      ) : (
        <div className={contentClass}>{content}</div>
      )}
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${label}`}
          onClick={onRemove}
          className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 className="size-4" />
        </button>
      )}
    </div>
  )
}

function AddInput({
  placeholder,
  disabled,
  onAdd,
}: {
  placeholder: string
  disabled: boolean
  /** False when the name was refused; the text then stays for correcting. */
  onAdd: (name: string) => boolean
}) {
  const [name, setName] = useState('')
  const trimmed = name.trim()
  const blocked = trimmed.length < 2 || disabled

  const submit = () => {
    if (blocked) return
    if (onAdd(trimmed)) setName('')
  }

  return (
    <div className="flex items-center gap-2">
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        // Enter adds the entry instead of submitting the event form.
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            submit()
          }
        }}
        placeholder={placeholder}
        maxLength={ORGANIZER_NAME_MAX}
        disabled={disabled}
        className="min-w-0 flex-1 rounded-md border border-gray-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--cares-primary)] disabled:bg-gray-50"
      />
      <button
        type="button"
        onClick={submit}
        disabled={blocked}
        className="inline-flex items-center gap-1 rounded-md bg-[var(--cares-primary)] px-2 py-1 text-sm text-white disabled:opacity-50"
      >
        <Plus className="size-4" />
        Add
      </button>
    </div>
  )
}
