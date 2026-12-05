import qrcode from 'qrcode-generator'
import { useMemo } from 'react'
import {
  CERTIFICATE_QR_DESIGNS,
  QR_ERROR_CORRECTION,
} from '../../../constants/certificate-qr'
import type { CertificateQrDesign } from '../../../types/certificate-template'

/** Finder patterns ("eyes") are 7 modules square, in three corners. */
const EYE = 7

interface CertificateQrCodeProps {
  value: string
  design: CertificateQrDesign
  color: string
  className?: string
  style?: React.CSSProperties
}

/** Corner radii of a rounded eye, in modules: ring, its hole, and the centre. */
const EYE_RING_RADIUS = 0.7
const EYE_HOLE_RADIUS = 0.4
const EYE_DOT_RADIUS = 0.3

/** A closed rounded-square path, so the ring can be cut out with even-odd. */
function roundedSquare(x: number, y: number, size: number, r: number): string {
  const far = size - 2 * r
  return (
    `M${x + r} ${y}h${far}a${r} ${r} 0 0 1 ${r} ${r}v${far}a${r} ${r} 0 0 1 ${-r} ${r}` +
    `h${-far}a${r} ${r} 0 0 1 ${-r} ${-r}v${-far}a${r} ${r} 0 0 1 ${r} ${-r}z`
  )
}

function isEye(row: number, col: number, count: number): boolean {
  const top = row < EYE
  const left = col < EYE
  return (top && left) || (top && col >= count - EYE) || (row >= count - EYE && left)
}

/**
 * A real, scannable QR drawn the way the app's qr_flutter draws it: modules
 * as squares or dots, and the eyes as a ring with a centre, square or round.
 * No margin: the caller supplies the white quiet zone.
 */
export function CertificateQrCode({
  value,
  design,
  color,
  className,
  style,
}: CertificateQrCodeProps) {
  const preset = CERTIFICATE_QR_DESIGNS[design]

  const { count, dark } = useMemo(() => {
    const code = qrcode(0, QR_ERROR_CORRECTION)
    code.addData(value)
    code.make()
    const size = code.getModuleCount()
    const cells: [number, number][] = []
    for (let row = 0; row < size; row += 1) {
      for (let col = 0; col < size; col += 1) {
        if (!isEye(row, col, size) && code.isDark(row, col)) cells.push([row, col])
      }
    }
    return { count: size, dark: cells }
  }, [value])

  const eyes: [number, number][] = [
    [0, 0],
    [0, count - EYE],
    [count - EYE, 0],
  ]

  return (
    <svg
      viewBox={`0 0 ${count} ${count}`}
      className={className}
      style={style}
      fill={color}
      shapeRendering={preset.modules === 'square' ? 'crispEdges' : undefined}
      role="img"
      aria-label="Verification QR code"
    >
      {dark.map(([row, col]) =>
        preset.modules === 'square' ? (
          // A hair over 1 so neighbours meet without seams, like qr_flutter's gapless.
          <rect key={`${row}:${col}`} x={col} y={row} width={1.02} height={1.02} />
        ) : (
          <circle key={`${row}:${col}`} cx={col + 0.5} cy={row + 0.5} r={0.5} />
        ),
      )}

      {eyes.map(([row, col]) =>
        preset.eyes === 'square' ? (
          <g key={`eye-${row}:${col}`}>
            <path
              fillRule="evenodd"
              d={`M${col} ${row}h7v7h-7z M${col + 1} ${row + 1}v5h5v-5z`}
            />
            <rect x={col + 2} y={row + 2} width={3} height={3} />
          </g>
        ) : (
          // Rounded squares, not circles: detectors find the eyes by their square outline.
          <g key={`eye-${row}:${col}`}>
            <path
              fillRule="evenodd"
              d={`${roundedSquare(col, row, 7, EYE_RING_RADIUS)} ${roundedSquare(col + 1, row + 1, 5, EYE_HOLE_RADIUS)}`}
            />
            <rect
              x={col + 2}
              y={row + 2}
              width={3}
              height={3}
              rx={EYE_DOT_RADIUS}
              ry={EYE_DOT_RADIUS}
            />
          </g>
        ),
      )}
    </svg>
  )
}
