import { Calendar, Clock, HandCoins, HeartHandshake, MapPinCheck, Users, type LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { formatCurrency, formatNumber } from '../../../constants/formatting'
import type { AnnualTotals as AnnualTotalsData } from '../../../types/annual-report'

interface TotalTileProps {
  icon: LucideIcon
  chipClass: string
  label: string
  value: string
  note: string
}

function TotalTile({ icon: Icon, chipClass, label, value, note }: TotalTileProps) {
  return (
    <Card size="sm" className="min-w-0 shadow-sm">
      <CardContent className="flex items-start gap-3">
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${chipClass}`}>
          <Icon aria-hidden className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] tracking-wider text-gray-500 uppercase">{label}</p>
          <p className="text-2xl leading-tight font-semibold text-gray-900 tabular-nums">{value}</p>
          <p className="truncate text-[12px] text-gray-400 tabular-nums" title={note}>
            {note}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

export function AnnualTotals({ totals }: { totals: AnnualTotalsData }) {
  return (
    <div className="mb-4 grid grid-cols-1 gap-4 *:min-w-0 sm:grid-cols-2 xl:grid-cols-3">
      <TotalTile
        icon={Calendar}
        chipClass="bg-emerald-50 text-emerald-600"
        label="Events held"
        value={formatNumber(totals.eventsHeld)}
        note={`${formatNumber(totals.eventsScheduled)} still scheduled · ${formatNumber(totals.eventsCancelled)} cancelled`}
      />
      <TotalTile
        icon={MapPinCheck}
        chipClass="bg-emerald-50 text-emerald-600"
        label="Attendance"
        value={`${totals.attendanceRate.toFixed(1)}%`}
        note={`${formatNumber(totals.attended)} of ${formatNumber(totals.registrations)} registrations · ${formatNumber(totals.absent)} absent`}
      />
      <TotalTile
        icon={Clock}
        chipClass="bg-gray-100 text-gray-600"
        label="Service hours"
        value={formatNumber(totals.serviceHours)}
        note="Credited from completed attendance"
      />
      <TotalTile
        icon={Users}
        chipClass="bg-[var(--cares-tag-volunteer-bg)] text-[var(--cares-tag-volunteer-text)]"
        label="Active volunteers"
        value={formatNumber(totals.activeVolunteers)}
        note={`${formatNumber(totals.newVolunteers)} joined during the year`}
      />
      <TotalTile
        icon={HandCoins}
        chipClass="bg-gray-100 text-gray-600"
        label="Donations confirmed"
        value={formatCurrency(totals.donationsAmount)}
        note={`${formatNumber(totals.donationsConfirmed)} confirmed donations to the year's events`}
      />
      <TotalTile
        icon={HeartHandshake}
        chipClass="bg-gray-100 text-gray-600"
        label="Beneficiaries reached"
        value={formatNumber(totals.beneficiariesReported)}
        note="Summed from approved monthly reports"
      />
    </div>
  )
}
