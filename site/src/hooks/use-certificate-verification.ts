import { useEffect, useState } from 'react'
import { verifyCertificate } from '../services/certificate-verification-service'
import type { VerifiedCertificate } from '../types/certificate-verification'

export type CertificateVerificationState =
  | { phase: 'idle' }
  | { phase: 'loading' }
  | { phase: 'invalid'; message: string }
  | { phase: 'valid'; certificate: VerifiedCertificate }

export function useCertificateVerification(
  code: string | undefined,
): CertificateVerificationState {
  // Keyed by code so a new code reads as loading without a sync reset in the effect.
  const [loaded, setLoaded] = useState<{
    code: string
    state: CertificateVerificationState
  } | null>(null)

  useEffect(() => {
    if (!code) return
    let cancelled = false
    void verifyCertificate(code).then((result) => {
      if (cancelled) return
      setLoaded({
        code,
        state:
          result.success && result.data
            ? { phase: 'valid', certificate: result.data }
            : {
                phase: 'invalid',
                message: result.message ?? 'Unable to verify this certificate',
              },
      })
    })
    return () => {
      cancelled = true
    }
  }, [code])

  if (!code) return { phase: 'idle' }
  if (loaded?.code !== code) return { phase: 'loading' }
  return loaded.state
}
