import { useCallback } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CertificateVerificationResult } from '../../components/certificate-verification/certificate-verification-result'
import { CertificateCodeForm } from '../../components/certificate-verification/certificate-code-form'
import { CERTIFICATE_VERIFY_PATH, HOME_PATH } from '../../constants/routes'
import { useCertificateVerification } from '../../hooks/use-certificate-verification'

/** `/verify/:code` is what the certificate's QR opens; `/verify` takes a typed code. */
export default function CertificateVerificationPage() {
  const { code } = useParams<{ code?: string }>()
  const navigate = useNavigate()
  const state = useCertificateVerification(code?.toUpperCase())

  const openCode = useCallback(
    (next: string) => navigate(`${CERTIFICATE_VERIFY_PATH}/${encodeURIComponent(next)}`),
    [navigate],
  )

  return (
    <div className="flex min-h-dvh flex-col items-center bg-[var(--cares-portal-bg)] px-4 py-10 sm:py-16">
      <Link to={HOME_PATH} className="mb-6 flex items-center gap-2" aria-label="CARES home">
        <img src="/transparent-logo.png" alt="" className="h-10 w-10" />
        <span className="text-[15px] font-bold tracking-wide text-[var(--cares-primary)]">CARES</span>
      </Link>

      <main className="flex w-full max-w-md flex-col gap-5">
        <p className="text-center text-[12px] font-semibold tracking-[0.12em] text-[var(--cares-muted)] uppercase">
          Certificate verification
        </p>
        <CertificateVerificationResult state={state} />
        {code && (
          <p className="text-center text-[13px] text-[var(--cares-body)]">Check another certificate</p>
        )}
        <div className="w-full rounded-2xl bg-white p-6 shadow-[0_6px_24px_rgba(27,67,50,0.10)] ring-1 ring-black/5 sm:p-8">
          <CertificateCodeForm onSubmit={openCode} />
        </div>
      </main>
    </div>
  )
}
