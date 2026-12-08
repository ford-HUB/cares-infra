import { useRef } from 'react'
import { cn } from '@/lib/utils'
import {
  PERIODIC_REPORTS_LABEL,
  PERIODIC_REPORTS_PANEL_ID,
  PERIODIC_REPORT_TABS,
  PERIODIC_REPORT_TAB_LABELS,
  periodicReportTabId,
} from '../../constants/periodic-reports'
import type { PeriodicReportTab } from '../../types/periodic-report'

interface PeriodicReportsTabsProps {
  value: PeriodicReportTab
  onChange: (tab: PeriodicReportTab) => void
}

/** A tablist: arrow keys, Home and End move between tabs, like any tab panel. */
export function PeriodicReportsTabs({ value, onChange }: PeriodicReportsTabsProps) {
  const refs = useRef<Partial<Record<PeriodicReportTab, HTMLButtonElement | null>>>({})

  const select = (tab: PeriodicReportTab) => {
    onChange(tab)
    refs.current[tab]?.focus()
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const at = PERIODIC_REPORT_TABS.indexOf(value)
    const last = PERIODIC_REPORT_TABS.length - 1
    const targets: Record<string, number> = {
      ArrowRight: at === last ? 0 : at + 1,
      ArrowLeft: at === 0 ? last : at - 1,
      Home: 0,
      End: last,
    }
    const next = targets[event.key]
    if (next === undefined) return
    event.preventDefault()
    select(PERIODIC_REPORT_TABS[next])
  }

  return (
    <div
      role="tablist"
      aria-label={PERIODIC_REPORTS_LABEL}
      onKeyDown={onKeyDown}
      className="flex gap-1 border-b border-gray-200"
    >
      {PERIODIC_REPORT_TABS.map((tab) => {
        const selected = tab === value
        return (
          <button
            key={tab}
            ref={(node) => {
              refs.current[tab] = node
            }}
            type="button"
            role="tab"
            id={periodicReportTabId(tab)}
            aria-selected={selected}
            aria-controls={PERIODIC_REPORTS_PANEL_ID}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab)}
            className={cn(
              '-mb-px border-b-2 px-3 py-2 text-[13px] font-medium transition-colors',
              'focus-visible:ring-2 focus-visible:ring-[var(--cares-primary)] focus-visible:outline-none',
              selected
                ? 'border-[var(--cares-primary)] text-gray-900'
                : 'border-transparent text-gray-500 hover:text-gray-700',
            )}
          >
            {PERIODIC_REPORT_TAB_LABELS[tab]}
          </button>
        )
      })}
    </div>
  )
}
