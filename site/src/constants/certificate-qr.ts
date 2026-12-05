import type {
  CertificateAccent,
  CertificateDesign,
  CertificateQrColor,
  CertificateQrDesign,
} from '../types/certificate-template'

/** How a design draws data modules and the three corner eyes. */
export type QrModuleShape = 'square' | 'circle'

interface QrDesignPreset {
  label: string
  description: string
  modules: QrModuleShape
  eyes: QrModuleShape
}

/**
 * Must match the server's `CERTIFICATE_QR_DESIGNS` and the app's
 * `certificate_verification_mark.dart`, which draws them with qr_flutter.
 * Only the shapes change, never the code, so each one scans the same.
 */
export const CERTIFICATE_QR_DESIGN_ORDER: CertificateQrDesign[] = [
  'classic',
  'dots',
  'rounded',
  'round_eyes',
]

export const CERTIFICATE_QR_DESIGNS: Record<CertificateQrDesign, QrDesignPreset> = {
  classic: {
    label: 'Classic',
    description: 'Square modules and square corners',
    modules: 'square',
    eyes: 'square',
  },
  dots: {
    label: 'Dots',
    description: 'Round dots with square corners',
    modules: 'circle',
    eyes: 'square',
  },
  rounded: {
    label: 'Rounded',
    description: 'Round dots and round corners',
    modules: 'circle',
    eyes: 'circle',
  },
  round_eyes: {
    label: 'Round eyes',
    description: 'Square modules with round corners',
    modules: 'square',
    eyes: 'circle',
  },
}

export const DEFAULT_QR_DESIGN: CertificateQrDesign = 'classic'

export const CERTIFICATE_QR_COLOR_ORDER: CertificateQrColor[] = ['ink', 'accent']

export const CERTIFICATE_QR_COLOR_LABELS: Record<CertificateQrColor, string> = {
  ink: 'Black',
  accent: 'Sheet accent',
}

export const DEFAULT_QR_COLOR: CertificateQrColor = 'ink'

/** The app's `certificateInk`. */
export const QR_INK = '#1f2937'

/** Each accent's 700 tone (the app's palette `headline`), dark enough on white to scan. */
export const QR_ACCENT_INKS: Record<CertificateAccent, string> = {
  emerald: '#047857',
  sky: '#0369a1',
  violet: '#6d28d9',
  rose: '#be123c',
  amber: '#b45309',
  slate: '#334155',
}

/** Same error correction as the app, so the preview has the same module grid. */
export const QR_ERROR_CORRECTION = 'M'

/** What the preview encodes; issued certificates encode their own verify link. */
export const QR_SAMPLE_URL = 'https://cares-online.com/verify/CERT-0000-000000-SAMPLE'

export function qrDesignOf(design: CertificateDesign): CertificateQrDesign {
  return design.qrDesign ?? DEFAULT_QR_DESIGN
}

export function qrColorOf(design: CertificateDesign): CertificateQrColor {
  return design.qrColor ?? DEFAULT_QR_COLOR
}

export function qrInkOf(design: CertificateDesign): string {
  return qrColorOf(design) === 'accent' ? QR_ACCENT_INKS[design.accent] : QR_INK
}
