import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { DEPARTMENT_LABELS, DEPARTMENT_ORDER } from '../../../constants/monthly-report'
import type { ReportDepartment } from '../../../types/monthly-report'
import { DepartmentChip } from './department-chip'

interface DepartmentFilterDialogProps {
  open: boolean
  /** Empty means every department. */
  selected: ReportDepartment[]
  /** Submissions per college under the other filters, shown beside each. */
  counts: Record<ReportDepartment, number>
  onOpenChange: (open: boolean) => void
  onApply: (departments: ReportDepartment[]) => void
}

/** Picks the colleges the Queue Reviewer list shows; nothing ticked shows them all. */
export function DepartmentFilterDialog({
  open,
  selected,
  counts,
  onOpenChange,
  onApply,
}: DepartmentFilterDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* DialogContent is a grid; a minmax(0,1fr) column keeps long college names from widening it past its box. */}
      <DialogContent className="grid-cols-[minmax(0,1fr)] gap-0 p-0 sm:max-w-md">
        {/* Remounted on each open so the draft starts from what is applied. */}
        {open && (
          <DepartmentFilterBody
            selected={selected}
            counts={counts}
            onCancel={() => onOpenChange(false)}
            onApply={onApply}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function DepartmentFilterBody({
  selected,
  counts,
  onCancel,
  onApply,
}: {
  selected: ReportDepartment[]
  counts: Record<ReportDepartment, number>
  onCancel: () => void
  onApply: (departments: ReportDepartment[]) => void
}) {
  const [draft, setDraft] = useState<ReportDepartment[]>(selected)

  const toggle = (department: ReportDepartment) =>
    setDraft((current) =>
      current.includes(department)
        ? current.filter((one) => one !== department)
        : [...current, department],
    )

  return (
    <>
      <DialogHeader className="border-b border-gray-100 px-4 py-3">
        <DialogTitle className="text-[15px]">Filter by department</DialogTitle>
        <DialogDescription className="text-[12px]">
          Show submissions from the colleges you tick. Tick none to show every college.
        </DialogDescription>
      </DialogHeader>

      <div className="flex items-center justify-between px-4 pt-3 pb-1 text-[12px]">
        <span className="text-gray-500">
          {draft.length === 0 ? 'All departments' : `${draft.length} selected`}
        </span>
        <span className="flex gap-1">
          <button
            type="button"
            onClick={() => setDraft([...DEPARTMENT_ORDER])}
            className="rounded-md px-2 py-1 font-medium text-[var(--cares-primary)] hover:bg-gray-50"
          >
            Select all
          </button>
          <button
            type="button"
            onClick={() => setDraft([])}
            disabled={draft.length === 0}
            className="rounded-md px-2 py-1 font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40"
          >
            Clear
          </button>
        </span>
      </div>

      <ul className="space-y-0.5 px-2 pb-3">
        {DEPARTMENT_ORDER.map((department) => {
          const checked = draft.includes(department)
          return (
            <li key={department}>
              <label
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 transition-colors',
                  checked ? 'bg-green-50/70' : 'hover:bg-gray-50',
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(department)}
                  className="h-4 w-4 shrink-0 accent-[var(--cares-primary)]"
                />
                <DepartmentChip department={department} />
                <span className="min-w-0 flex-1 truncate text-[13px] text-gray-700">
                  {DEPARTMENT_LABELS[department]}
                </span>
                <span className="shrink-0 text-[12px] text-gray-400 tabular-nums">
                  {counts[department]}
                </span>
              </label>
            </li>
          )
        })}
      </ul>

      <DialogFooter className="mx-0 mb-0 rounded-b-xl border-t border-gray-100 px-4 py-3">
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="button"
          size="sm"
          // Every college ticked is the same as no filter.
          onClick={() => onApply(draft.length === DEPARTMENT_ORDER.length ? [] : draft)}
        >
          Apply
        </Button>
      </DialogFooter>
    </>
  )
}
