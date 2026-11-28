import type { CertificateOrientation } from '../types/certificate-template'
import type { DeploymentStatus } from '../types/deployed-certificate'

export const DEPLOYMENT_STATUS_FILTER_ALL = 'all' as const
export type DeploymentStatusFilter =
  | typeof DEPLOYMENT_STATUS_FILTER_ALL
  | DeploymentStatus

export type DeploymentViewMode = 'grid' | 'table'

export const DEPLOYMENT_STATUS_ORDER: DeploymentStatus[] = [
  'distributing',
  'scheduled',
  'paused',
  'completed',
]

export const DEPLOYMENT_STATUS_LABELS: Record<DeploymentStatus, string> = {
  distributing: 'Distributing',
  scheduled: 'Scheduled',
  paused: 'Paused',
  completed: 'Completed',
}

export const DEPLOYMENT_STATUS_BADGE_STYLES: Record<DeploymentStatus, string> = {
  distributing: 'bg-emerald-50 text-emerald-700',
  scheduled: 'bg-sky-50 text-sky-700',
  paused: 'bg-amber-50 text-amber-700',
  completed: 'bg-gray-100 text-gray-600',
}

export const DEPLOYMENT_STATUS_DOT_STYLES: Record<DeploymentStatus, string> = {
  distributing: 'bg-emerald-500',
  scheduled: 'bg-sky-500',
  paused: 'bg-amber-500',
  completed: 'bg-gray-400',
}

export const DEPLOYMENT_STATUS_BAR_STYLES: Record<DeploymentStatus, string> = {
  distributing: 'bg-emerald-500',
  scheduled: 'bg-sky-400',
  paused: 'bg-amber-400',
  completed: 'bg-gray-300',
}

export const DEPLOYMENT_STATUS_HINTS: Record<DeploymentStatus, string> = {
  distributing: 'Sheets are being released to participants right now.',
  scheduled: 'Queued — release starts once the event is closed out.',
  paused: 'Held by a director; nothing is being released.',
  completed: 'Every covered participant has their certificate.',
}

export const DEPLOYMENT_STATUS_FILTERS: {
  value: DeploymentStatusFilter
  label: string
}[] = [
  { value: DEPLOYMENT_STATUS_FILTER_ALL, label: 'All statuses' },
  ...DEPLOYMENT_STATUS_ORDER.map((status) => ({
    value: status as DeploymentStatusFilter,
    label: DEPLOYMENT_STATUS_LABELS[status],
  })),
]

export const DEPLOYMENT_SORT_OPTIONS = [
  { value: 'recent', label: 'Most recent' },
  { value: 'distribution', label: 'Least distributed' },
  { value: 'participants', label: 'Largest event' },
] as const

export type DeploymentSort = (typeof DEPLOYMENT_SORT_OPTIONS)[number]['value']

export const DISTRIBUTION_BEHIND_THRESHOLD = 0.6

export const DEPLOYMENT_SKELETON_CARDS = 6
export const DEPLOYMENT_SKELETON_ROWS = 8

/** US Letter in points, like the app's PDF; both are the sheet's 4:3. */
export const CERTIFICATE_SHEET_PAGE_PT: Record<
  CertificateOrientation,
  [width: number, height: number]
> = {
  landscape: [792, 594],
  portrait: [594, 792],
}

/** The full canvas caps the sheet at 56rem / 42rem inside its 1rem padding. */
export const CERTIFICATE_SHEET_RENDER_WIDTH_PX: Record<CertificateOrientation, number> = {
  landscape: 928,
  portrait: 704,
}

/** About 200 dpi on the page; enough to print, small enough for a few hundred sheets. */
export const CERTIFICATE_SHEET_PIXEL_RATIO = 2.5
export const CERTIFICATE_SHEET_JPEG_QUALITY = 0.92
