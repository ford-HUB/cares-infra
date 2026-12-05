import type {
  CertificateDesign,
  CertificateElementId,
  CertificateElementPosition,
  CertificateLayout,
  CertificateOrientation,
  StoredCertificateLayout,
} from '../types/certificate-template'

export const CERTIFICATE_ELEMENT_ORDER: CertificateElementId[] = [
  'headline',
  'title',
  'body',
  'seal',
  'signatures',
  'qr',
]

export const CERTIFICATE_ELEMENT_LABELS: Record<CertificateElementId, string> = {
  headline: 'Headline',
  title: 'Award name',
  body: 'Award text',
  seal: 'Seal',
  signatures: 'Signatures',
  qr: 'Verification QR',
}

/**
 * Centre of the QR where the app has always drawn it: 3.5% in from the
 * bottom-right corner. The mark is a fixed share of the sheet's width, so its
 * height in sheet percent depends on the orientation.
 */
export const QR_CORNER_POSITION: Record<CertificateOrientation, CertificateElementPosition> = {
  landscape: { x: 88, y: 87 },
  portrait: { x: 88, y: 91 },
}

export function defaultCertificateLayout(
  orientation: CertificateOrientation,
): CertificateLayout {
  return {
    headline: { x: 50, y: 25 },
    title: { x: 50, y: 43 },
    body: { x: 50, y: 58 },
    seal: { x: 50, y: 73 },
    signatures: { x: 50, y: 88 },
    qr: { ...QR_CORNER_POSITION[orientation] },
  }
}

/** The QR mark's size in cqw (shares of the sheet's width), as the app draws it. */
export const QR_MARK_WIDTH_CQW = 17
export const QR_MARK_HEIGHT_CQW = 14.8

/** Clear space kept between the mark and the sheet's edge, in sheet percent. */
export const QR_EDGE_MARGIN = 1

/** Sheet height in cqw: the sheet is 4:3 or 3:4. */
const SHEET_HEIGHT_CQW: Record<CertificateOrientation, number> = {
  landscape: 75,
  portrait: (100 * 4) / 3,
}

/**
 * Keeps the whole mark on the sheet: a QR cut off by the edge won't scan.
 * The centre stays half the mark's size, plus a margin, from every edge.
 */
export function clampQrPosition(
  position: CertificateElementPosition,
  orientation: CertificateOrientation,
): CertificateElementPosition {
  const halfX = QR_MARK_WIDTH_CQW / 2 + QR_EDGE_MARGIN
  const halfY =
    ((QR_MARK_HEIGHT_CQW / 2) * 100) / SHEET_HEIGHT_CQW[orientation] + QR_EDGE_MARGIN
  return {
    x: Math.min(100 - halfX, Math.max(halfX, position.x)),
    y: Math.min(100 - halfY, Math.max(halfY, position.y)),
  }
}

/** Older designs have no QR position; they get the corner they always printed in. */
export function withQrPosition(
  layout: StoredCertificateLayout,
  orientation: CertificateOrientation,
): CertificateLayout {
  return {
    ...layout,
    qr: clampQrPosition(layout.qr ?? QR_CORNER_POSITION[orientation], orientation),
  }
}

/** Shown on the QR stand-in; each issued certificate prints its own. */
export const QR_SAMPLE_CODE = 'CERT-0000-000000-SAMPLE'
export const QR_SAMPLE_RECIPIENT = 'Recipient name'

/** The QR has a fixed size and no typography, and stays out of centring and spacing. */
export function isTextElement(id: CertificateElementId): boolean {
  return id !== 'qr'
}

export const LAYOUT_MIN = 4
export const LAYOUT_MAX = 96

export const SNAP_THRESHOLD = 1.2

export const DISTRIBUTE_TOP = 12
export const DISTRIBUTE_BOTTOM = 88

export const NUDGE_STEP = 0.5
export const NUDGE_STEP_LARGE = 2.5

export const RULER_TICK_STEP = 5
export const RULER_LABEL_STEP = 25

export function isElementVisible(
  id: CertificateElementId,
  design: CertificateDesign,
): boolean {
  if (id === 'seal') return design.showSeal
  if (id === 'signatures') return design.signatories.length > 0
  return true
}

export function clampPosition(value: number): number {
  return Math.min(LAYOUT_MAX, Math.max(LAYOUT_MIN, value))
}

export function snapToGuides(value: number, guides: number[]): number {
  const hit = guides.find((guide) => Math.abs(guide - value) <= SNAP_THRESHOLD)
  return hit ?? value
}

export function centerHorizontally(
  layout: CertificateLayout,
  ids: CertificateElementId[],
): CertificateLayout {
  const next = { ...layout }
  ids.forEach((id) => {
    next[id] = { ...next[id], x: 50 }
  })
  return next
}

export function distributeVertically(
  layout: CertificateLayout,
  ids: CertificateElementId[],
): CertificateLayout {
  if (ids.length === 0) return layout

  const ordered = [...ids].sort((a, b) => layout[a].y - layout[b].y)
  const span = DISTRIBUTE_BOTTOM - DISTRIBUTE_TOP
  const step = ordered.length > 1 ? span / (ordered.length - 1) : 0

  const next = { ...layout }
  ordered.forEach((id, index) => {
    next[id] = {
      ...next[id],
      y: ordered.length > 1 ? DISTRIBUTE_TOP + step * index : 50,
    }
  })
  return next
}

/** Inlined as data URLs in the mock. */
export const FRAME_SVG_MAX_BYTES = 1024 * 1024
export const FRAME_SVG_ACCEPTED_TYPES = 'image/svg+xml'
