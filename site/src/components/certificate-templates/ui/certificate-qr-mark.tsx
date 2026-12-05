import {
  QR_SAMPLE_CODE,
  QR_SAMPLE_RECIPIENT,
} from '../../../constants/certificate-layout'
import {
  QR_SAMPLE_URL,
  qrDesignOf,
  qrInkOf,
} from '../../../constants/certificate-qr'
import type { CertificateDesign } from '../../../types/certificate-template'
import { CertificateQrCode } from './certificate-qr-code'

interface CertificateQrMarkProps {
  design: CertificateDesign
}

/**
 * The verification QR the app prints on each issued certificate, in the
 * template's QR design: same proportions (cqw of the sheet) as
 * `CertificateVerificationMark` on mobile, so where it sits here is where it
 * prints. The preview encodes a sample link; each certificate has its own.
 */
export function CertificateQrMark({ design }: CertificateQrMarkProps) {
  return (
    <div aria-hidden className="flex w-full flex-col items-center leading-[1.3]">
      {/* The white margin is the QR's quiet zone; scanners need it clear. */}
      <span className="block bg-white p-[1.0625cqw]">
        <CertificateQrCode
          value={QR_SAMPLE_URL}
          design={qrDesignOf(design)}
          color={qrInkOf(design)}
          className="block h-[8.5cqw] w-[8.5cqw]"
        />
      </span>
      <span className="mt-[0.4cqw] text-[1.05cqw] font-semibold tracking-[0.04em] whitespace-nowrap text-gray-900">
        {QR_SAMPLE_CODE}
      </span>
      <span className="max-w-full truncate text-[0.945cqw] text-gray-500">
        Certified: {QR_SAMPLE_RECIPIENT}
      </span>
      <span className="text-[0.8925cqw] whitespace-nowrap text-gray-500">
        Scan to verify
      </span>
    </div>
  )
}
