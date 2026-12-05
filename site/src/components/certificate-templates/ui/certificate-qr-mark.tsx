import {
  QR_SAMPLE_CODE,
  QR_SAMPLE_RECIPIENT,
  qrScale,
  qrSizeOf,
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

/** At the default size, in cqw: the same as `CertificateVerificationMark` on mobile. */
const CODE_CQW = 8.5
const CAPTION_GAP_CQW = 0.4
const CODE_TEXT_CQW = 1.05
const RECIPIENT_TEXT_CQW = 0.945
const SCAN_TEXT_CQW = 0.8925

/**
 * The verification QR the app prints on each issued certificate, in the
 * template's QR design and size: same proportions (cqw of the sheet) as
 * `CertificateVerificationMark` on mobile, so what is placed here is what
 * prints. The preview encodes a sample link; each certificate has its own.
 */
export function CertificateQrMark({ design }: CertificateQrMarkProps) {
  const scale = qrScale(qrSizeOf(design))
  const cqw = (base: number) => `${base * scale}cqw`
  const code = CODE_CQW * scale

  return (
    <div aria-hidden className="flex w-full flex-col items-center leading-[1.3]">
      {/* The white margin is the QR's quiet zone (an eighth of the code); scanners need it clear. */}
      <span className="block bg-white" style={{ padding: `${code / 8}cqw` }}>
        <CertificateQrCode
          value={QR_SAMPLE_URL}
          design={qrDesignOf(design)}
          color={qrInkOf(design)}
          className="block"
          style={{ width: `${code}cqw`, height: `${code}cqw` }}
        />
      </span>
      <span
        className="font-semibold tracking-[0.04em] whitespace-nowrap text-gray-900"
        style={{ marginTop: cqw(CAPTION_GAP_CQW), fontSize: cqw(CODE_TEXT_CQW) }}
      >
        {QR_SAMPLE_CODE}
      </span>
      <span
        className="max-w-full truncate text-gray-500"
        style={{ fontSize: cqw(RECIPIENT_TEXT_CQW) }}
      >
        Certified: {QR_SAMPLE_RECIPIENT}
      </span>
      <span
        className="whitespace-nowrap text-gray-500"
        style={{ fontSize: cqw(SCAN_TEXT_CQW) }}
      >
        Scan to verify
      </span>
    </div>
  )
}
