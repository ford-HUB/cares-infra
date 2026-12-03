import dayjs from 'dayjs'
import {
  ANNUAL_REPORT_ALL_DEPARTMENTS_LABEL,
  ANNUAL_REPORT_NOTE,
  formatReportPeriod,
} from '../constants/annual-report'
import { formatNumber } from '../constants/formatting'
import {
  ANNUAL_REPORT_PDF_FILENAME,
  PDF_DATE_FORMAT,
  PDF_FILENAME_DATE_FORMAT,
} from '../constants/pdf-export'
import type { AnnualReport } from '../types/annual-report'
import { PdfReport } from './pdf/pdf-report'

/** The built-in PDF font has no peso sign. */
function pesos(value: number) {
  return `PHP ${formatNumber(value)}`
}

function percent(value: number) {
  return `${value.toFixed(1)}%`
}

function monthName(period: string) {
  return formatReportPeriod(period, true)
}

export function exportAnnualReportPdf(data: AnnualReport) {
  const { totals } = data
  const report = new PdfReport({ landscape: true })
  const scope = data.department ?? ANNUAL_REPORT_ALL_DEPARTMENTS_LABEL

  report.title(`Annual Report ${data.year}`, ANNUAL_REPORT_NOTE, [
    { label: 'Year', value: `January – December ${data.year}` },
    { label: 'Scope', value: scope },
    { label: 'Data as of', value: dayjs(data.generatedAt).format(PDF_DATE_FORMAT) },
  ])

  report.heading('Year at a glance')
  report.facts([
    {
      label: 'Events held',
      value: formatNumber(totals.eventsHeld),
      note: `${formatNumber(totals.eventsScheduled)} scheduled · ${formatNumber(totals.eventsCancelled)} cancelled`,
    },
    {
      label: 'Attendance',
      value: `${formatNumber(totals.attended)} / ${formatNumber(totals.registrations)}`,
      note: `${percent(totals.attendanceRate)} attended · ${formatNumber(totals.absent)} absent`,
    },
    { label: 'Service hours', value: formatNumber(totals.serviceHours) },
    {
      label: 'Volunteers',
      value: formatNumber(totals.activeVolunteers),
      note: `active · ${formatNumber(totals.newVolunteers)} joined this year`,
    },
    {
      label: 'Donations',
      value: pesos(totals.donationsAmount),
      note: `${formatNumber(totals.donationsConfirmed)} confirmed`,
    },
    {
      label: 'Beneficiaries',
      value: formatNumber(totals.beneficiariesReported),
      note: 'from approved monthly reports',
    },
  ], 3)

  report.heading('Month by month')
  report.table(
    ['Month', 'Events held', 'Registered', 'Attended', 'Service hours', 'Donations', 'Reports'],
    data.months.map((month) => [
      monthName(month.period),
      formatNumber(month.eventsHeld),
      formatNumber(month.registrations),
      formatNumber(month.attended),
      formatNumber(month.serviceHours),
      pesos(month.donationsAmount),
      [
        month.reportsApproved && `${month.reportsApproved} approved`,
        month.reportsPending && `${month.reportsPending} under review`,
        month.reportsReturned && `${month.reportsReturned} returned`,
      ]
        .filter(Boolean)
        .join(', ') || 'None',
    ]),
    {
      numericColumns: [1, 2, 3, 4, 5],
      foot: [
        'Total',
        formatNumber(totals.eventsHeld),
        formatNumber(totals.registrations),
        formatNumber(totals.attended),
        formatNumber(totals.serviceHours),
        pesos(totals.donationsAmount),
        `${formatNumber(data.approvedReports.length)} approved`,
      ],
    },
  )

  if (data.departments.length > 0) {
    report.heading('By department')
    report.table(
      ['Department', 'Events', 'Registered', 'Attended', 'Service hours'],
      data.departments.map((row) => [
        row.department,
        formatNumber(row.events),
        formatNumber(row.registrations),
        formatNumber(row.attended),
        formatNumber(row.serviceHours),
      ]),
      { numericColumns: [1, 2, 3, 4] },
    )
  }

  report.heading('By category')
  report.table(
    ['Category', 'Events', 'Registered', 'Completed', 'Pending', 'Absent'],
    data.categories.map((row) => [
      row.category,
      formatNumber(row.events),
      formatNumber(row.registrations),
      formatNumber(row.outcomes.completed),
      formatNumber(row.outcomes.pending),
      formatNumber(row.outcomes.absent),
    ]),
    { numericColumns: [1, 2, 3, 4, 5], emptyMessage: 'No events this year.' },
  )

  report.heading('Top events by attendance')
  report.table(
    ['Event', 'Date', 'Category', 'Registered', 'Attended', 'Service hours'],
    data.topEvents.map((event) => [
      event.title,
      dayjs(event.date).format(PDF_DATE_FORMAT),
      event.category,
      formatNumber(event.registrations),
      formatNumber(event.attended),
      formatNumber(event.serviceHours),
    ]),
    { numericColumns: [3, 4, 5], emptyMessage: 'No events this year.' },
  )

  report.heading('Approved monthly reports', `${formatNumber(data.approvedReports.length)} filed`)
  report.table(
    ['Reference', 'Month', 'Department', 'Events', 'Volunteers', 'Hours', 'Beneficiaries', 'Approved by'],
    data.approvedReports.map((row) => [
      row.reference,
      monthName(row.period),
      row.department,
      formatNumber(row.events),
      formatNumber(row.volunteers),
      formatNumber(row.serviceHours),
      formatNumber(row.beneficiaries),
      [row.reviewerName, row.decidedAt && dayjs(row.decidedAt).format(PDF_DATE_FORMAT)]
        .filter(Boolean)
        .join(' · ') || '—',
    ]),
    { numericColumns: [3, 4, 5, 6], emptyMessage: 'No monthly report was approved this year.' },
  )

  const slug = (data.department ?? 'all')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
  report.save(
    `${ANNUAL_REPORT_PDF_FILENAME}-${data.year}-${slug}-${dayjs().format(PDF_FILENAME_DATE_FORMAT)}.pdf`,
  )
}

