import { Check, ChevronDown, ChevronRight, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Skeleton } from '@/components/ui/skeleton'
import { ORGANIZER_NAME_MAX, organizerLabel } from '../../../constants/event'
import type { EventOrganizersState } from '../../../hooks/use-event-organizers'

interface OrganizerPickerProps {
  value: string
  onChange: (value: string) => void
  hasError: boolean
  /** May switch the list into edit state to add / remove entries; others can only pick. */
  canManage: boolean
  list: EventOrganizersState
}

/**
 * Dropdown of organizers; a parent may open into its own list of sub items.
 * It is pick-only until a manager turns on edit state with the pencil.
 */
export function OrganizerPicker({ value, onChange, hasError, canManage, list }: OrganizerPickerProps) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null)
  const { organizers, loading, error } = list
  const managing = canManage && editing

  const stopEditing = () => {
    setEditing(false)
    setConfirmRemove(null)
  }

  const toggleOpen = () => {
    if (open) stopEditing()
    setOpen(!open)
  }

  const labels = organizers.flatMap((parent) => [
    parent.name,
    ...parent.children.map((child) => organizerLabel(parent.name, child.name)),
  ])
  const notListed = value !== '' && !loading && !labels.includes(value)

  const pick = (label: string) => {
    onChange(label)
    stopEditing()
    setOpen(false)
  }

  const remove = async (organizerId: string) => {
    setConfirmRemove(null)
    const result = await list.remove(organizerId)
    if (!result.success) toast.error(result.message)
  }

  // Without the list the event could not be saved at all, so typing stays possible.
  if (!loading && error) {
    return (
      <div>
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

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={toggleOpen}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border p-2 text-left focus:outline-none focus:ring-2 focus:ring-[var(--cares-primary)] ${
          hasError ? 'border-red-500' : 'border-gray-300'
        }`}
      >
        <span className={`truncate ${value ? 'text-gray-900' : 'text-gray-400'}`}>
          {value || 'Select organizer'}
        </span>
        <ChevronDown className={`size-4 shrink-0 text-gray-500 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {notListed && <p className="mt-1 text-xs text-gray-500">Not in the list · kept as saved</p>}

      {open && (
        <div className="mt-1 rounded-lg border border-gray-200 bg-white shadow-sm">
          {canManage && !loading && (
            <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-3 py-1.5">
              <span className="text-xs text-gray-500">{editing ? 'Editing list' : 'Organizers'}</span>
              {editing ? (
                <button
                  type="button"
                  onClick={stopEditing}
                  className="inline-flex items-center gap-1 rounded-md bg-[var(--cares-primary)] px-2 py-1 text-xs font-medium text-white"
                >
                  <Check className="size-3.5" />
                  Save
                </button>
              ) : (
                <button
                  type="button"
                  aria-label="Edit organizer list"
                  title="Edit list"
                  onClick={() => setEditing(true)}
                  className="rounded-md p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                >
                  <Pencil className="size-4" />
                </button>
              )}
            </div>
          )}
          <ul className="max-h-72 overflow-y-auto py-1" role="listbox" aria-label="Organizers">
            {loading &&
              [0, 1, 2].map((i) => (
                <li key={i} className="px-3 py-2">
                  <Skeleton className="h-4 w-3/4" />
                </li>
              ))}
            {!loading && !error && organizers.length === 0 && (
              <li className="px-3 py-2 text-sm text-gray-500">
                No organizers yet.
                {managing ? ' Add one below.' : canManage ? ' Use the pencil to add one.' : ''}
              </li>
            )}
            {organizers.map((parent) => {
              const isOpen = expanded === parent.organizer_id
              const canExpand = parent.children.length > 0 || managing
              return (
                <li key={parent.organizer_id}>
                  <Row
                    label={parent.name}
                    selected={value === parent.name}
                    onPick={() => pick(parent.name)}
                    count={parent.children.length}
                    toggle={
                      canExpand
                        ? {
                            open: isOpen,
                            onToggle: () => setExpanded(isOpen ? null : parent.organizer_id),
                          }
                        : undefined
                    }
                    removing={confirmRemove === parent.organizer_id}
                    removeNote={parent.children.length > 0 ? 'and its sub items' : undefined}
                    onAskRemove={managing ? () => setConfirmRemove(parent.organizer_id) : undefined}
                    onRemove={() => void remove(parent.organizer_id)}
                    onCancelRemove={() => setConfirmRemove(null)}
                  />
                  {isOpen && canExpand && (
                    <ul className="ml-6 border-l border-gray-100">
                      {parent.children.map((child) => {
                        const label = organizerLabel(parent.name, child.name)
                        return (
                          <li key={child.organizer_id}>
                            <Row
                              label={child.name}
                              selected={value === label}
                              onPick={() => pick(label)}
                              removing={confirmRemove === child.organizer_id}
                              onAskRemove={
                                managing ? () => setConfirmRemove(child.organizer_id) : undefined
                              }
                              onRemove={() => void remove(child.organizer_id)}
                              onCancelRemove={() => setConfirmRemove(null)}
                            />
                          </li>
                        )
                      })}
                      {managing && (
                        <li className="px-3 py-1.5">
                          <AddInput
                            placeholder={`Add under ${parent.name}`}
                            onAdd={(name) => list.add(name, parent.organizer_id)}
                          />
                        </li>
                      )}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
          {managing && (
            <div className="border-t border-gray-100 px-3 py-2">
              <AddInput placeholder="Add organizer" onAdd={(name) => list.add(name)} />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

interface RowProps {
  label: string
  selected: boolean
  onPick: () => void
  count?: number
  toggle?: { open: boolean; onToggle: () => void }
  removing: boolean
  removeNote?: string
  onAskRemove?: () => void
  onRemove: () => void
  onCancelRemove: () => void
}

function Row({ label, selected, onPick, count, toggle, removing, removeNote, onAskRemove, onRemove, onCancelRemove }: RowProps) {
  if (removing) {
    return (
      <div className="flex items-center justify-between gap-2 bg-red-50 px-3 py-1.5 text-sm">
        <span className="truncate text-red-700">
          Remove {label}
          {removeNote ? ` ${removeNote}` : ''}?
        </span>
        <span className="flex shrink-0 gap-2">
          <button type="button" onClick={onRemove} className="font-medium text-red-700 hover:underline">
            Remove
          </button>
          <button type="button" onClick={onCancelRemove} className="text-gray-600 hover:underline">
            Keep
          </button>
        </span>
      </div>
    )
  }
  return (
    <div className={`group flex items-center gap-1 px-1 ${selected ? 'bg-[var(--cares-primary)]/10' : 'hover:bg-gray-50'}`}>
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
      <button
        type="button"
        role="option"
        aria-selected={selected}
        onClick={onPick}
        className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left text-sm text-gray-800"
      >
        <span className="truncate">{label}</span>
        {count ? <span className="shrink-0 text-xs text-gray-400">{count}</span> : null}
        {selected && <Check className="ml-auto size-4 shrink-0 text-[var(--cares-primary)]" />}
      </button>
      {onAskRemove && (
        <button
          type="button"
          aria-label={`Remove ${label}`}
          onClick={onAskRemove}
          className="rounded p-1 text-gray-400 opacity-0 hover:bg-red-50 hover:text-red-600 focus:opacity-100 group-hover:opacity-100"
        >
          <Trash2 className="size-4" />
        </button>
      )}
    </div>
  )
}

function AddInput({
  placeholder,
  onAdd,
}: {
  placeholder: string
  onAdd: (name: string) => Promise<{ success: true } | { success: false; message: string }>
}) {
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const trimmed = name.trim()

  const submit = async () => {
    if (trimmed.length < 2 || saving) return
    setSaving(true)
    const result = await onAdd(trimmed)
    setSaving(false)
    if (result.success) setName('')
    else toast.error(result.message)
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
            void submit()
          }
        }}
        placeholder={placeholder}
        maxLength={ORGANIZER_NAME_MAX}
        className="min-w-0 flex-1 rounded-md border border-gray-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--cares-primary)]"
      />
      <button
        type="button"
        onClick={() => void submit()}
        disabled={trimmed.length < 2 || saving}
        aria-busy={saving}
        className="inline-flex items-center gap-1 rounded-md bg-[var(--cares-primary)] px-2 py-1 text-sm text-white disabled:opacity-50"
      >
        {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
        Add
      </button>
    </div>
  )
}
