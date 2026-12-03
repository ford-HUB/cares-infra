import { CheckCircle2, ShieldAlert } from 'lucide-react'
import { Skeleton } from '../ui/skeleton'
import { formatDateShort } from '../../constants/formatting'
import { TEMPLATE_CATEGORY_LABELS } from '../../constants/certificate-templates'
import type { CertificateVerificationState } from '../../hooks/use-certificate-verification'
import type { VerifiedCertificate } from '../../types/certificate-verification'

const CARD_CLASS = 'w-full rounded-2xl bg-white p-6 shadow-[0_6px_24px_rgba(27,67,50,0.10)] ring-1 ring-black/5 sm:p-8'

function formatHours(hours: number): string {
  return `${hours % 1 === 0 ? hours : hours.toFixed(1)} hour${hours === 1 ? '' : 's'}`
}

function ValidCertificate({ certificate }: { certificate: VerifiedCertificate }) {
  const rows: Array<[string, string]> = [
    ['Certified name', certificate.recipient_name],
    ['Event', certificate.event_name],
    ['Event date', formatDateShort(certificate.event_date)],
    ['Certificate', `${TEMPLATE_CATEGORY_LABELS[certificate.category]} · ${certificate.template_name}`],
    ['Issued by', certificate.organization],
    ['Issued on', formatDateShort(certificate.issued_at)],
  ]
  if (certificate.hours_rendered > 0) {
    rows.splice(3, 0, ['Hours rendered', formatHours(certificate.hours_rendered)])
  }

  return (
    <article className={CARD_CLASS}>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[12px] font-semibold text-emerald-800 ring-1 ring-emerald-200">
        <CheckCircle2 aria-hidden className="h-3.5 w-3.5" />
        Authentic
      </span>
      <h1 className="mt-4 text-[22px] leading-tight font-bold text-[var(--cares-heading)] sm:text-[24px]">
        This certificate is genuine
      </h1>
      <p className="mt-2 text-[14px] leading-relaxed text-[var(--cares-body)]">
        It was issued through UCLM CARES and matches our records for{' '}
        <strong className="font-semibold text-[var(--cares-heading)]">{certificate.recipient_name}</strong>.
      </p>

      <dl className="mt-5 grid grid-cols-1 gap-3 rounded-xl bg-[var(--cares-bg)] p-4 text-[13px] sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[var(--cares-muted)]">{label}</dt>
            <dd className="mt-0.5 font-medium break-words text-[var(--cares-heading)]">{value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-4 font-mono text-[12px] tracking-wide text-[var(--cares-muted)]">
        Code {certificate.verification_code}
      </p>
    </article>
  )
}

function InvalidCertificate({ message }: { message: string }) {
  return (
    <article className={CARD_CLASS}>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-[12px] font-semibold text-red-800 ring-1 ring-red-200">
        <ShieldAlert aria-hidden className="h-3.5 w-3.5" />
        Not verified
      </span>
      <h1 className="mt-4 text-[20px] leading-tight font-bold text-[var(--cares-heading)]">
        We couldn't verify this certificate
      </h1>
      <p className="mt-2 text-[14px] leading-relaxed text-[var(--cares-body)]">{message}</p>
      <p className="mt-3 text-[13px] leading-relaxed text-[var(--cares-body)]">
        A certificate that can't be verified here may have been altered or was not issued by UCLM CARES.
      </p>
    </article>
  )
}

export function CertificateVerificationSkeleton() {
  return (
    <div aria-busy aria-label="Verifying certificate" className={CARD_CLASS}>
      <Skeleton className="h-6 w-24 rounded-full" />
      <Skeleton className="mt-4 h-7 w-3/4" />
      <Skeleton className="mt-3 h-4 w-full" />
      <Skeleton className="mt-5 h-32 w-full rounded-xl" />
    </div>
  )
}

export function CertificateVerificationResult({ state }: { state: CertificateVerificationState }) {
  if (state.phase === 'loading') return <CertificateVerificationSkeleton />
  if (state.phase === 'valid') return <ValidCertificate certificate={state.certificate} />
  if (state.phase === 'invalid') return <InvalidCertificate message={state.message} />
  return null
}
