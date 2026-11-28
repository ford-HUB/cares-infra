import { DEPLOYMENT_STATUS_LABELS } from '../constants/deployed-certificates'
import { formatTimestamp } from '../constants/formatting'
import type { DeployedCertificate } from '../types/deployed-certificate'

const CSV_HEADERS = [
  'Reference',
  'Event',
  'Event date',
  'Venue',
  'Certificate',
  'Status',
  'Participants',
  'Distributed',
  'Pending',
  'Opened',
  'Deployed at',
  'Deployed by',
] as const

function escapeCell(value: string | number): string {
  const text = String(value)
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** The deployments as listed, so the file matches the filters on screen. */
export function exportDeployedCertificatesCsv(deployments: DeployedCertificate[]) {
  const rows = deployments.map((one) =>
    [
      one.reference,
      one.event.name,
      formatTimestamp(one.event.date),
      one.event.venue,
      one.templateName,
      DEPLOYMENT_STATUS_LABELS[one.status],
      one.participants,
      one.distributed,
      Math.max(one.participants - one.distributed, 0),
      one.claimed,
      formatTimestamp(one.deployedAt),
      one.deployedBy,
    ]
      .map(escapeCell)
      .join(','),
  )

  const csv = [CSV_HEADERS.join(','), ...rows].join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))

  const link = document.createElement('a')
  link.href = url
  link.download = 'live-certificates.csv'
  link.click()

  URL.revokeObjectURL(url)
}
