import { DEPLOYMENT_STATUS_ORDER } from '../../constants/deployed-certificates'
import type {
  CertificateDesign,
  CertificateSignatory,
  CertificateTemplateCategory,
  CertificateOrientation,
  StoredCertificateLayout,
} from '../../types/certificate-template'
import type {
  CertificateRecipient,
  DeployedCertificate,
  DeployedCertificateCounts,
  DeploymentStatus,
} from '../../types/deployed-certificate'
import { withQrPosition } from '../../constants/certificate-layout'
import { apiClient, parseApiError } from '../api-client'
import { resolveDesignAssets } from './certificate-asset-cache'

const DEPLOYMENTS_URL = '/api/v1/certificate-deployments'

interface DeployedSignatoryApi {
  id: string
  coordinator_id: string
  name: string
  title: string
  department: string
  signature_token: string
  has_signature: boolean
}

interface DeployedDesignApi {
  accent: CertificateDesign['accent']
  frame: CertificateDesign['frame']
  frame_svg_url?: string
  frame_svg_name?: string
  layout: StoredCertificateLayout
  font: NonNullable<CertificateDesign['font']>
  element_fonts: NonNullable<CertificateDesign['elementFonts']>
  element_sizes: NonNullable<CertificateDesign['elementSizes']>
  element_widths: NonNullable<CertificateDesign['elementWidths']>
  element_heights: NonNullable<CertificateDesign['elementHeights']>
  element_aligns: NonNullable<CertificateDesign['elementAligns']>
  /** Absent on designs saved before weight and underline existed. */
  element_weights?: NonNullable<CertificateDesign['elementWeights']>
  element_underlines?: NonNullable<CertificateDesign['elementUnderlines']>
  /** Absent on designs saved before the award-name field. */
  title?: string
  headline: string
  body: string
  show_seal: boolean
  seal_label: string
  seal_style?: CertificateDesign['sealStyle']
  seal_accent?: CertificateDesign['sealAccent']
  seal_svg_url?: string
  seal_svg_name?: string
  /** Absent on designs saved before QR designs existed. */
  qr_design?: CertificateDesign['qrDesign']
  qr_color?: CertificateDesign['qrColor']
  /** Absent on designs saved before the QR could be resized. */
  qr_size?: number
  images: CertificateDesign['images']
  signatories: DeployedSignatoryApi[]
}

interface DeployedCertificateApi {
  id: string
  reference: string
  template_id: string
  template_name: string
  category: CertificateTemplateCategory
  orientation: CertificateOrientation
  design: DeployedDesignApi
  event: { id: string; name: string; venue: string; date: string }
  status: DeploymentStatus
  participants: number
  distributed: number
  claimed: number
  deployed_at: string
  deployed_by: string
}

function mapSignatory(signatory: DeployedSignatoryApi): CertificateSignatory {
  return {
    id: signatory.id,
    coordinatorId: signatory.coordinator_id,
    name: signatory.name,
    title: signatory.title,
    department: signatory.department,
    signatureToken: signatory.signature_token,
    hasSignature: signatory.has_signature,
  }
}

function mapDesign(
  design: DeployedDesignApi,
  orientation: CertificateOrientation,
): CertificateDesign {
  return {
    accent: design.accent,
    frame: design.frame,
    frameSvgUrl: design.frame_svg_url,
    frameSvgName: design.frame_svg_name,
    layout: withQrPosition(design.layout, orientation, design.qr_size),
    font: design.font,
    elementFonts: design.element_fonts,
    elementSizes: design.element_sizes,
    elementWidths: design.element_widths,
    elementHeights: design.element_heights,
    elementAligns: design.element_aligns,
    elementWeights: design.element_weights ?? {},
    elementUnderlines: design.element_underlines ?? {},
    title: design.title,
    headline: design.headline,
    body: design.body,
    showSeal: design.show_seal,
    sealLabel: design.seal_label,
    sealStyle: design.seal_style,
    sealAccent: design.seal_accent,
    sealSvgUrl: design.seal_svg_url,
    sealSvgName: design.seal_svg_name,
    qrDesign: design.qr_design,
    qrColor: design.qr_color,
    qrSize: design.qr_size,
    images: design.images,
    signatories: design.signatories.map(mapSignatory),
  }
}

/** Frozen design still references template artwork, so it needs the private-bucket resolver. */
async function mapDeployment(
  deployment: DeployedCertificateApi,
): Promise<DeployedCertificate> {
  return {
    id: deployment.id,
    reference: deployment.reference,
    templateId: deployment.template_id,
    templateName: deployment.template_name,
    category: deployment.category,
    orientation: deployment.orientation,
    design: await resolveDesignAssets(mapDesign(deployment.design, deployment.orientation)),
    event: deployment.event,
    status: deployment.status,
    participants: deployment.participants,
    distributed: deployment.distributed,
    claimed: deployment.claimed,
    deployedAt: deployment.deployed_at,
    deployedBy: deployment.deployed_by,
  }
}

export async function listDeployedCertificates(): Promise<DeployedCertificate[]> {
  try {
    const { data: body } = await apiClient.get<{
      ok: true
      data: DeployedCertificateApi[]
    }>(DEPLOYMENTS_URL)

    return Promise.all(body.data.map(mapDeployment))
  } catch (error) {
    throw new Error(parseApiError(error), { cause: error })
  }
}

/** Re-deploying re-cuts the record; the server refuses once sheets are out. */
export async function deployCertificateTemplate(
  templateId: string,
  eventId: number,
): Promise<DeployedCertificate> {
  try {
    const { data: body } = await apiClient.post<{
      ok: true
      data: DeployedCertificateApi
    }>(DEPLOYMENTS_URL, {
      certificate_template_id: templateId,
      event_id: eventId,
    })

    return mapDeployment(body.data)
  } catch (error) {
    throw new Error(parseApiError(error), { cause: error })
  }
}

/** `scheduled` is not settable by hand. */
export async function updateDeploymentStatus(
  id: string,
  status: Exclude<DeploymentStatus, 'scheduled'>,
): Promise<DeployedCertificate> {
  try {
    const { data: body } = await apiClient.patch<{
      ok: true
      data: DeployedCertificateApi
    }>(`${DEPLOYMENTS_URL}/${id}/status`, { status })

    return mapDeployment(body.data)
  } catch (error) {
    throw new Error(parseApiError(error), { cause: error })
  }
}

interface CertificateRecipientApi {
  id: string
  certificate_number: string
  user_id: string
  recipient_name: string
  hours_rendered: number
  issued_at: string
  claimed_at: string | null
  fill: CertificateRecipient['fill']
}

export async function listCertificateRecipients(
  deploymentId: string,
): Promise<CertificateRecipient[]> {
  try {
    const { data: body } = await apiClient.get<{
      ok: true
      data: CertificateRecipientApi[]
    }>(`${DEPLOYMENTS_URL}/${deploymentId}/recipients`)

    return body.data.map((row) => ({
      id: row.id,
      certificateNumber: row.certificate_number,
      userId: row.user_id,
      name: row.recipient_name,
      hoursRendered: row.hours_rendered,
      issuedAt: row.issued_at,
      claimedAt: row.claimed_at,
      fill: row.fill,
    }))
  } catch (error) {
    throw new Error(parseApiError(error), { cause: error })
  }
}

export interface RemindResult {
  reminded: number
  awaitingFeedback: number
  awaitingAttendance: number
}

/** Server sends at most one reminder per person per day. */
export async function remindPendingRecipients(
  deploymentId: string,
): Promise<RemindResult> {
  try {
    const { data: body } = await apiClient.post<{
      ok: true
      data: {
        deployment_id: string
        reminded: number
        awaiting_feedback: number
        awaiting_attendance: number
      }
    }>(`${DEPLOYMENTS_URL}/${deploymentId}/remind`)

    return {
      reminded: body.data.reminded,
      awaitingFeedback: body.data.awaiting_feedback,
      awaitingAttendance: body.data.awaiting_attendance,
    }
  } catch (error) {
    throw new Error(parseApiError(error), { cause: error })
  }
}

/** Distributed and pending are parts of `participants`; events is a distinct count. */
export function countDeployedCertificates(
  deployments: DeployedCertificate[],
): DeployedCertificateCounts {
  const byStatus = DEPLOYMENT_STATUS_ORDER.reduce(
    (all, status) => ({ ...all, [status]: 0 }),
    {} as Record<DeploymentStatus, number>,
  )

  const events = new Set<string>()
  let participants = 0
  let distributed = 0
  let claimed = 0

  for (const one of deployments) {
    byStatus[one.status] += 1
    events.add(one.event.id)
    participants += one.participants
    distributed += one.distributed
    claimed += one.claimed
  }

  return {
    deployments: deployments.length,
    events: events.size,
    participants,
    distributed,
    pending: Math.max(participants - distributed, 0),
    claimed,
    byStatus,
  }
}

export function distributionShare(deployment: DeployedCertificate): number {
  return deployment.participants > 0
    ? deployment.distributed / deployment.participants
    : 0
}
