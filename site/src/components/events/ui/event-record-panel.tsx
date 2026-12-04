import { Lock } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { isInHousekeeping } from '../../../constants/event'
import { formatCurrency, formatDateTime, formatNumber } from '../../../constants/formatting'
import type { EventRecordState } from '../../../hooks/use-event-record'
import type { EventRecord } from '../../../types/event'

function RecordGroup({ title, items }: { title: string; items: Array<[string, string]> }) {
  return (
    <div>
      <h4 className="mb-1.5 text-[11px] font-semibold tracking-wider text-gray-500 uppercase">{title}</h4>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[13px]">
        {items.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-2">
            <dt className="text-gray-500">{label}</dt>
            <dd className="font-medium text-gray-900 tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function RecordBody({ record }: { record: EventRecord }) {
  const { attendance, certificates, donations, evaluations } = record
  return (
    <div className="space-y-4">
      <RecordGroup
        title="Attendance"
        items={[
          ['Registered', formatNumber(attendance.registered)],
          ['Attended', formatNumber(attendance.attended)],
          ['Absent', formatNumber(attendance.absent)],
          ['Unresolved', formatNumber(attendance.unresolved)],
          ['Hours rendered', formatNumber(attendance.hours_rendered)],
        ]}
      />
      <RecordGroup
        title="Certificates"
        items={[
          ['Issued', formatNumber(certificates.issued)],
          ['Claimed', formatNumber(certificates.claimed)],
        ]}
      />
      <RecordGroup
        title="Donations (confirmed)"
        items={[
          ['Donations', formatNumber(donations.confirmed)],
          ['Funds', formatCurrency(donations.funds_total)],
          ['Goods items', formatNumber(donations.goods_items)],
        ]}
      />
      <RecordGroup
        title="Evaluations"
        items={[
          ['Submitted', formatNumber(evaluations.submitted)],
          [
            'Average rating',
            evaluations.average_rating == null ? '—' : `${evaluations.average_rating} / 5`,
          ],
        ]}
      />
      <p className="text-[12px] text-gray-500">
        {record.status === 'Cancelled' && record.closed_at
          ? `Cancelled ${formatDateTime(record.closed_at)}`
          : `Ended ${formatDateTime(record.completed_at)}`}
        {record.housekeeping_at &&
          ` · ${isInHousekeeping(record) ? 'in housekeeping since' : 'moves to housekeeping'} ${formatDateTime(record.housekeeping_at)}`}
      </p>
    </div>
  )
}

function lockLabel(record: EventRecord | null): string {
  if (!record) return 'Read-only'
  if (isInHousekeeping(record)) return 'Housekeeping · read-only'
  return record.status === 'Cancelled' ? 'Cancelled · read-only' : 'Completed · read-only'
}

/** Housekeeping record of a completed or cancelled event; replaces editing once it is locked. */
export function EventRecordPanel({ state }: { state: EventRecordState }) {
  if (state.phase === 'idle') return null

  return (
    <section className="mt-5 rounded-lg border border-gray-200 bg-gray-50 p-4" aria-label="Event record">
      <div className="mb-3 flex items-center gap-2">
        <Lock aria-hidden className="h-4 w-4 text-gray-500" />
        <h3 className="text-sm font-semibold text-gray-900">Event record</h3>
        <span className="ml-auto text-[11px] text-gray-500">
          {lockLabel(state.phase === 'ready' ? state.record : null)}
        </span>
      </div>
      {state.phase === 'loading' && (
        <div aria-busy aria-label="Loading event record" className="space-y-2">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      )}
      {state.phase === 'error' && <p className="text-[13px] text-red-700">{state.message}</p>}
      {state.phase === 'ready' && <RecordBody record={state.record} />}
    </section>
  )
}
