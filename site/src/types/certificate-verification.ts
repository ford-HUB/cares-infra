import type { CertificateTemplateCategory } from './certificate-template'

/** From `GET /api/v1/certificate-verification/:code`. */
export interface VerifiedCertificate {
  certificate_number: string
  verification_code: string
  recipient_name: string
  event_name: string
  event_date: string
  hours_rendered: number
  organization: string
  template_name: string
  category: CertificateTemplateCategory
  issued_at: string
}
