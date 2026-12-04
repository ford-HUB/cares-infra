import { apiClient, parseApiError } from './api-client'
import type { ApiResponse } from '../types/portal-roles'
import type { VerifiedCertificate } from '../types/certificate-verification'

interface CertificateVerificationEnvelope {
  ok: boolean
  message?: string
  data?: VerifiedCertificate
}

/** Public endpoint: anyone holding a certificate can check it. */
export async function verifyCertificate(
  code: string,
): Promise<ApiResponse<VerifiedCertificate>> {
  try {
    const { data } = await apiClient.get<CertificateVerificationEnvelope>(
      `/api/v1/certificate-verification/${encodeURIComponent(code)}`,
    )
    if (!data.ok || !data.data) {
      return {
        success: false,
        data: null,
        message: data.message ?? 'Unable to verify this certificate',
      }
    }
    return { success: true, data: data.data, message: data.message }
  } catch (error) {
    return { success: false, data: null, message: parseApiError(error) }
  }
}
