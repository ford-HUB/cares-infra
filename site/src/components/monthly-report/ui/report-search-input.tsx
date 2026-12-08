import { Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ReportSearchInputProps {
  value: string
  onChange: (value: string) => void
  placeholder: string
  /** Read by screen readers; the placeholder alone is not a label. */
  label: string
  className?: string
}

/** The search box used across Periodic Reports and Queue Reviewer. */
export function ReportSearchInput({
  value,
  onChange,
  placeholder,
  label,
  className,
}: ReportSearchInputProps) {
  return (
    <div className={cn('relative', className)}>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-gray-400"
      />
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && value) {
            event.stopPropagation()
            onChange('')
          }
        }}
        aria-label={label}
        placeholder={placeholder}
        className="h-9 w-full rounded-lg border border-gray-200 bg-white pr-8 pl-9 text-[13px] text-gray-700 focus:border-transparent focus:ring-2 focus:ring-[var(--cares-primary)] focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute top-1/2 right-1.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 focus-visible:ring-2 focus-visible:ring-[var(--cares-primary)] focus-visible:outline-none"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}
