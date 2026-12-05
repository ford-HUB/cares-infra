import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import {
  CERTIFICATE_QR_COLOR_LABELS,
  CERTIFICATE_QR_COLOR_ORDER,
  CERTIFICATE_QR_DESIGNS,
  CERTIFICATE_QR_DESIGN_ORDER,
  QR_SAMPLE_URL,
  qrColorOf,
  qrDesignOf,
  qrInkOf,
} from '../../../constants/certificate-qr'
import type {
  CertificateDesign,
  CertificateQrColor,
  CertificateQrDesign,
} from '../../../types/certificate-template'
import { CertificateQrCode } from './certificate-qr-code'

interface CertificateQrStyleFieldProps {
  design: CertificateDesign
  onDesignChange: (design: CertificateQrDesign) => void
  onColorChange: (color: CertificateQrColor) => void
}

/** Each tile is a real code in that design, so what is picked is what prints. */
export function CertificateQrStyleField({
  design,
  onDesignChange,
  onColorChange,
}: CertificateQrStyleFieldProps) {
  const current = qrDesignOf(design)
  const ink = qrInkOf(design)

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-4 gap-1.5">
        {CERTIFICATE_QR_DESIGN_ORDER.map((one) => {
          const preset = CERTIFICATE_QR_DESIGNS[one]
          const selected = one === current

          return (
            <Tooltip key={one}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onDesignChange(one)}
                  className={cn(
                    'flex flex-col items-center gap-1 rounded-lg border p-2 transition-colors',
                    'focus-visible:ring-2 focus-visible:ring-[var(--cares-primary)] focus-visible:outline-none',
                    selected
                      ? 'border-[var(--cares-primary)] bg-gray-50'
                      : 'border-gray-200 hover:bg-gray-50',
                  )}
                >
                  <span className="block bg-white p-1">
                    <CertificateQrCode
                      value={QR_SAMPLE_URL}
                      design={one}
                      color={ink}
                      className="block h-10 w-10"
                    />
                  </span>
                  <span className="truncate text-[11px] text-gray-600">
                    {preset.label}
                  </span>
                </button>
              </TooltipTrigger>
              <TooltipContent>{preset.description}</TooltipContent>
            </Tooltip>
          )
        })}
      </div>

      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={qrColorOf(design)}
        onValueChange={(value) => value && onColorChange(value as CertificateQrColor)}
        aria-label="QR colour"
      >
        {CERTIFICATE_QR_COLOR_ORDER.map((color) => (
          <ToggleGroupItem key={color} value={color}>
            {CERTIFICATE_QR_COLOR_LABELS[color]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}
