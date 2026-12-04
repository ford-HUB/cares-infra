import { Archive, CalendarDays } from 'lucide-react'
import { HOUSEKEEPING_BUFFER_DAYS } from '../../../constants/event'

export type ManageEventsTab = 'events' | 'housekeeping'

interface ManageEventsTabsProps {
  tab: ManageEventsTab
  eventsCount: number
  housekeepingCount: number
  initialized: boolean
  onChange: (tab: ManageEventsTab) => void
}

const TABS: { id: ManageEventsTab; label: string; icon: typeof Archive }[] = [
  { id: 'events', label: 'Events', icon: CalendarDays },
  { id: 'housekeeping', label: 'Housekeeping', icon: Archive },
]

/** Events vs. closed events past the buffer, which are kept read-only for the record. */
export function ManageEventsTabs({
  tab,
  eventsCount,
  housekeepingCount,
  initialized,
  onChange,
}: ManageEventsTabsProps) {
  const counts: Record<ManageEventsTab, number> = {
    events: eventsCount,
    housekeeping: housekeepingCount,
  }

  return (
    <div className="mb-4 shrink-0">
      <div role="tablist" aria-label="Event lists" className="flex gap-1 border-b border-gray-200">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = tab === id
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(id)}
              className={`-mb-px flex items-center gap-2 border-b-2 px-3 py-2 text-[13px] font-medium transition-colors ${
                active
                  ? 'border-[var(--cares-primary)] text-[var(--cares-primary)]'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
              {initialized && (
                <span
                  className={`rounded-full px-1.5 text-[11px] tabular-nums ${
                    active ? 'bg-[var(--cares-primary)]/10' : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {counts[id]}
                </span>
              )}
            </button>
          )
        })}
      </div>
      {tab === 'housekeeping' && (
        <p className="mt-2 text-[12px] text-gray-500">
          Completed and cancelled events move here {HOUSEKEEPING_BUFFER_DAYS} days after they end or are
          cancelled. They are read-only; open one to see its final record.
        </p>
      )}
    </div>
  )
}
