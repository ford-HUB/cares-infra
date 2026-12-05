import {
  AlignCenterHorizontal,
  AlignVerticalSpaceAround,
  RotateCcw,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { CERTIFICATE_ACCENT_STYLES } from '../../constants/certificate-design'
import { CERTIFICATE_FRAME_PRESETS } from '../../constants/certificate-frames'
import {
  CERTIFICATE_ELEMENT_LABELS,
  CERTIFICATE_ELEMENT_ORDER,
  NUDGE_STEP,
  NUDGE_STEP_LARGE,
  QR_MARK_HEIGHT_CQW,
  QR_MARK_WIDTH_CQW,
  QR_SIZE_STEP,
  SHEET_HEIGHT_CQW,
  centerHorizontally,
  clampPosition,
  clampQrPosition,
  clampQrSize,
  defaultCertificateLayout,
  distributeVertically,
  isElementVisible,
  isTextElement,
  qrSizeOf,
  snapToGuides,
} from '../../constants/certificate-layout'
import {
  bringToFront,
  clampImageSize,
  sendToBack,
} from '../../constants/certificate-images'
import { DEFAULT_CERTIFICATE_FONT } from '../../constants/certificate-fonts'
import {
  clampElementHeight,
  clampElementWidth,
  elementAlign,
  elementFontSize,
  elementHeight,
  elementUnderline,
  elementWeight,
  elementWidth,
} from '../../constants/certificate-typography'
import type {
  CertificateDesign,
  CertificateElementId,
  CertificateElementPosition,
  CertificateFontId,
  CertificateFontWeight,
  CertificateTextAlign,
  CertificateImage,
  CertificateImageShape,
  CertificateLayout,
  CertificateOrientation,
} from '../../types/certificate-template'
import { CertificateAlignField } from './ui/certificate-align-field'
import { CertificateBlockContent } from './ui/certificate-block-content'
import { CertificateFontPicker } from './ui/certificate-font-picker'
import { CertificateFontSizeField } from './ui/certificate-font-size-field'
import { CertificateImageBox, type ResizeHandle } from './ui/certificate-image-box'
import { CertificateFrameOrnament } from './ui/certificate-frame-ornament'
import { CertificateRuler } from './ui/certificate-ruler'
import { CertificateTextStyleField } from './ui/certificate-text-style-field'

/** Corner handles carry both axes, so one drag resizes the whole box. */
const BLOCK_HANDLES = [
  {
    id: 'nw',
    className: '-top-1 -left-1 h-2.5 w-2.5 cursor-nwse-resize',
    dx: -1,
    dy: -1,
  },
  {
    id: 'ne',
    className: '-top-1 -right-1 h-2.5 w-2.5 cursor-nesw-resize',
    dx: 1,
    dy: -1,
  },
  {
    id: 'se',
    className: '-right-1 -bottom-1 h-2.5 w-2.5 cursor-nwse-resize',
    dx: 1,
    dy: 1,
  },
  {
    id: 'sw',
    className: '-bottom-1 -left-1 h-2.5 w-2.5 cursor-nesw-resize',
    dx: -1,
    dy: 1,
  },
  {
    id: 'n',
    className: '-top-1 left-1/2 h-2 w-6 -translate-x-1/2 cursor-ns-resize',
    dx: 0,
    dy: -1,
  },
  {
    id: 's',
    className: '-bottom-1 left-1/2 h-2 w-6 -translate-x-1/2 cursor-ns-resize',
    dx: 0,
    dy: 1,
  },
  {
    id: 'w',
    className: '-left-1 top-1/2 h-6 w-2 -translate-y-1/2 cursor-ew-resize',
    dx: -1,
    dy: 0,
  },
  {
    id: 'e',
    className: '-right-1 top-1/2 h-6 w-2 -translate-y-1/2 cursor-ew-resize',
    dx: 1,
    dy: 0,
  },
] as const

type BlockHandle = (typeof BLOCK_HANDLES)[number]

/** The QR keeps its shape, so it only gets the corners. */
const QR_HANDLES = BLOCK_HANDLES.filter((handle) => handle.dx !== 0 && handle.dy !== 0)

/** Keys that grow or shrink the selected QR. */
const QR_SIZE_KEYS: Record<string, number> = {
  '+': QR_SIZE_STEP,
  '=': QR_SIZE_STEP,
  '-': -QR_SIZE_STEP,
  _: -QR_SIZE_STEP,
}

interface CertificateLayoutEditorProps {
  design: CertificateDesign
  orientation: CertificateOrientation
  title: string
  onLayoutChange: (layout: CertificateLayout) => void
  onImagesChange: (images: CertificateImage[]) => void
  /** `null` target sets the sheet font. */
  onFontChange: (target: CertificateElementId | null, font: CertificateFontId) => void
  /** Size in points. */
  onSizeChange: (target: CertificateElementId, size: number) => void
  /** Percent of sheet width. */
  onWidthChange: (target: CertificateElementId, width: number) => void
  onAlignChange: (target: CertificateElementId, align: CertificateTextAlign) => void
  /** Percent of sheet height. */
  onHeightChange: (target: CertificateElementId, height: number) => void
  /** `undefined` falls back to the frame's weight. */
  onWeightChange: (
    target: CertificateElementId,
    weight: CertificateFontWeight | undefined,
  ) => void
  onUnderlineChange: (target: CertificateElementId, underline: boolean) => void
  /**
   * Percent of sheet width; the parent re-holds the QR on the sheet at the new
   * size, from `from` when given (a drag's start, so shrinking back undoes it).
   */
  onQrSizeChange: (size: number, from?: CertificateElementPosition) => void
}

/** Positions are sheet percentages, so a layout holds at any print size. */
export function CertificateLayoutEditor({
  design,
  orientation,
  title,
  onLayoutChange,
  onImagesChange,
  onFontChange,
  onSizeChange,
  onWidthChange,
  onAlignChange,
  onHeightChange,
  onWeightChange,
  onUnderlineChange,
  onQrSizeChange,
}: CertificateLayoutEditorProps) {
  const sheetRef = useRef<HTMLDivElement>(null)
  const [selected, setSelected] = useState<CertificateElementId | null>(null)
  const [dragging, setDragging] = useState<CertificateElementId | null>(null)
  const [resizing, setResizing] = useState<CertificateElementId | null>(null)
  const [hovered, setHovered] = useState<CertificateElementId | null>(null)
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [guides, setGuides] = useState<{ x: boolean; y: boolean }>({
    x: false,
    y: false,
  })

  const accent = CERTIFICATE_ACCENT_STYLES[design.accent]
  const preset = CERTIFICATE_FRAME_PRESETS[design.frame]
  const portrait = orientation === 'portrait'
  const uploaded = Boolean(design.frameSvgUrl)
  const qrSize = qrSizeOf(design)

  const visible = CERTIFICATE_ELEMENT_ORDER.filter((id) => isElementVisible(id, design))
  const textBlocks = visible.filter(isTextElement)
  // The text tools act on a selected text block; with the QR selected they have nothing to change.
  const textTarget = selected && isTextElement(selected) ? selected : null
  const textToolsOff = selected !== null && textTarget === null
  const active = dragging ?? selected
  const marker = active ? design.layout[active] : undefined

  // The QR is held fully on the sheet so it still scans; text blocks use the general bounds.
  const place = (id: CertificateElementId, x: number, y: number) =>
    id === 'qr'
      ? clampQrPosition({ x, y }, orientation, qrSize)
      : { x: clampPosition(x), y: clampPosition(y) }

  const move = (id: CertificateElementId, x: number, y: number) => {
    // The other blocks' axes are guides too, so a caption can be squared to the seal.
    const others = visible.filter((one) => one !== id)
    const snappedX = snapToGuides(x, [50, ...others.map((one) => design.layout[one].x)])
    const snappedY = snapToGuides(y, [50, ...others.map((one) => design.layout[one].y)])

    setGuides({ x: snappedX === 50, y: snappedY === 50 })
    onLayoutChange({
      ...design.layout,
      [id]: place(id, snappedX, snappedY),
    })
  }

  const startDrag = (id: CertificateElementId) => (event: React.PointerEvent) => {
    if (event.button !== 0) return
    event.preventDefault()

    const sheet = sheetRef.current?.getBoundingClientRect()
    if (!sheet) return

    const origin = { ...design.layout[id] }
    const startX = event.clientX
    const startY = event.clientY

    setSelected(id)
    setDragging(id)

    const onMove = (moveEvent: PointerEvent) => {
      move(
        id,
        origin.x + ((moveEvent.clientX - startX) / sheet.width) * 100,
        origin.y + ((moveEvent.clientY - startY) / sheet.height) * 100,
      )
    }

    const onUp = () => {
      setDragging(null)
      setGuides({ x: false, y: false })
      window.removeEventListener('pointermove', onMove)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp, { once: true })
  }

  const patchImage = (id: string, patch: Partial<CertificateImage>) =>
    onImagesChange(
      design.images.map((one) => (one.id === id ? { ...one, ...patch } : one)),
    )

  const startImageDrag = (image: CertificateImage) => (event: React.PointerEvent) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()

    const sheet = sheetRef.current?.getBoundingClientRect()
    if (!sheet) return

    const origin = { x: image.x, y: image.y }
    const startX = event.clientX
    const startY = event.clientY

    setSelected(null)
    setSelectedImage(image.id)

    const onMove = (moveEvent: PointerEvent) => {
      patchImage(image.id, {
        x: clampPosition(origin.x + ((moveEvent.clientX - startX) / sheet.width) * 100),
        y: clampPosition(
          origin.y + ((moveEvent.clientY - startY) / sheet.height) * 100,
        ),
      })
    }

    const onUp = () => window.removeEventListener('pointermove', onMove)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp, { once: true })
  }

  /** The opposite edge stays fixed; the grabbed corner moves. */
  const startImageResize =
    (image: CertificateImage) =>
    (handle: ResizeHandle) =>
    (event: React.PointerEvent) => {
      if (event.button !== 0) return
      event.preventDefault()
      event.stopPropagation()

      const sheet = sheetRef.current?.getBoundingClientRect()
      if (!sheet) return

      const origin = { ...image }
      const startX = event.clientX
      const startY = event.clientY

      setSelectedImage(image.id)

      const onMove = (moveEvent: PointerEvent) => {
        const deltaX = ((moveEvent.clientX - startX) / sheet.width) * 100
        const deltaY = ((moveEvent.clientY - startY) / sheet.height) * 100

        const width = handle.dx
          ? clampImageSize(origin.width + deltaX * handle.dx)
          : origin.width
        const height = handle.dy
          ? clampImageSize(origin.height + deltaY * handle.dy)
          : origin.height

        patchImage(image.id, {
          width,
          height,
          // Centre shifts by half the edge delta, pinning the opposite edge.
          x: clampPosition(origin.x + (handle.dx * (width - origin.width)) / 2),
          y: clampPosition(origin.y + (handle.dy * (height - origin.height)) / 2),
        })
      }

      const onUp = () => window.removeEventListener('pointermove', onMove)
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp, { once: true })
    }

  /** Resizes around the centre; the first drag starts from the measured text height. */
  const startBoxResize =
    (id: CertificateElementId, handle: BlockHandle) => (event: React.PointerEvent) => {
      if (event.button !== 0) return
      event.preventDefault()
      event.stopPropagation()

      const sheet = sheetRef.current?.getBoundingClientRect()
      const block = event.currentTarget.parentElement
      if (!sheet || !block) return

      const startWidth = elementWidth(design, id)
      const startHeight =
        elementHeight(design, id) ?? (block.offsetHeight / sheet.height) * 100
      const startX = event.clientX
      const startY = event.clientY

      setSelected(id)
      setResizing(id)

      const onMove = (moveEvent: PointerEvent) => {
        if (handle.dx) {
          const delta = ((moveEvent.clientX - startX) / sheet.width) * 100
          onWidthChange(id, clampElementWidth(startWidth + delta * handle.dx * 2))
        }
        if (handle.dy) {
          const delta = ((moveEvent.clientY - startY) / sheet.height) * 100
          onHeightChange(id, clampElementHeight(startHeight + delta * handle.dy * 2))
        }
      }

      const onUp = () => {
        setResizing(null)
        window.removeEventListener('pointermove', onMove)
      }

      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp, { once: true })
    }

  /**
   * Resizes the QR around its centre, keeping its shape: whichever way the
   * corner is pulled further sets the size.
   */
  const startQrResize = (handle: BlockHandle) => (event: React.PointerEvent) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()

    const sheet = sheetRef.current?.getBoundingClientRect()
    if (!sheet) return

    const startSize = qrSize
    const startPosition = { ...design.layout.qr }
    const startX = event.clientX
    const startY = event.clientY
    // Sheet-height percent to mark width: through cqw, then the mark's aspect.
    const heightToWidth =
      (SHEET_HEIGHT_CQW[orientation] / 100) * (QR_MARK_WIDTH_CQW / QR_MARK_HEIGHT_CQW)

    setSelected('qr')
    setResizing('qr')

    const onMove = (moveEvent: PointerEvent) => {
      const byWidth = ((moveEvent.clientX - startX) / sheet.width) * 100 * handle.dx * 2
      const byHeight =
        ((moveEvent.clientY - startY) / sheet.height) * 100 * handle.dy * 2 * heightToWidth
      const delta = Math.abs(byWidth) >= Math.abs(byHeight) ? byWidth : byHeight
      onQrSizeChange(clampQrSize(startSize + delta), startPosition)
    }

    const onUp = () => {
      setResizing(null)
      window.removeEventListener('pointermove', onMove)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp, { once: true })
  }

  // Arrow keys nudge the selected block, so a layout can be finished without a mouse.
  // On the QR, + and - resize it.
  const onKeyDown = (id: CertificateElementId) => (event: React.KeyboardEvent) => {
    const grow = id === 'qr' ? QR_SIZE_KEYS[event.key] : undefined
    if (grow !== undefined) {
      event.preventDefault()
      onQrSizeChange(clampQrSize(qrSize + grow))
      return
    }

    const step = event.shiftKey ? NUDGE_STEP_LARGE : NUDGE_STEP
    const position = design.layout[id]

    const deltas: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    const delta = deltas[event.key]
    if (!delta) return

    event.preventDefault()
    onLayoutChange({
      ...design.layout,
      [id]: place(id, position.x + delta[0], position.y + delta[1]),
    })
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] tracking-wider text-gray-500 uppercase">
          Layout editor
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Targets the selected block, or the whole sheet when none is selected. */}
          <CertificateFontPicker
            target={textTarget}
            value={
              textTarget
                ? (design.elementFonts?.[textTarget] ?? DEFAULT_CERTIFICATE_FONT)
                : (design.font ?? DEFAULT_CERTIFICATE_FONT)
            }
            disabled={textToolsOff}
            onChange={(font) => onFontChange(textTarget, font)}
          />
          <CertificateFontSizeField
            value={elementFontSize(design, textTarget ?? 'body')}
            disabled={!textTarget}
            onChange={(size) => textTarget && onSizeChange(textTarget, size)}
          />
          <CertificateTextStyleField
            weight={textTarget ? elementWeight(design, textTarget) : undefined}
            underline={textTarget ? elementUnderline(design, textTarget) : false}
            disabled={!textTarget}
            onWeightChange={(weight) => textTarget && onWeightChange(textTarget, weight)}
            onUnderlineChange={(underline) =>
              textTarget && onUnderlineChange(textTarget, underline)
            }
          />
          <CertificateAlignField
            value={elementAlign(design, textTarget ?? 'body')}
            disabled={!textTarget}
            onChange={(align) => textTarget && onAlignChange(textTarget, align)}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onLayoutChange(centerHorizontally(design.layout, textBlocks))}
          >
            <AlignCenterHorizontal className="h-3.5 w-3.5" />
            Center
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              onLayoutChange(distributeVertically(design.layout, textBlocks))
            }
          >
            <AlignVerticalSpaceAround className="h-3.5 w-3.5" />
            Space evenly
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              const layout = defaultCertificateLayout(orientation)
              onLayoutChange({
                ...layout,
                qr: clampQrPosition(layout.qr, orientation, qrSize),
              })
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* Sized to the available space so the whole certificate stays in view. */}
      <div className="flex min-h-0 flex-1 justify-center">
        <div className="grid h-full grid-cols-[1.25rem_auto_1.25rem] grid-rows-[1.25rem_minmax(0,1fr)_1.25rem]">
          <span />
          <CertificateRuler orientation="horizontal" marker={marker?.x} />
          <span />

          <CertificateRuler orientation="vertical" marker={marker?.y} />

          <div
            ref={sheetRef}
            className={cn(
              // A ratio, not the page's fixed 24px — see `CertificateCanvas`.
              'relative @container h-full w-auto max-w-full overflow-hidden cares-light-surface bg-white bg-contain bg-center bg-no-repeat text-center leading-normal shadow-sm',
              !uploaded && preset.sheet,
              !uploaded && accent.frame,
              portrait ? 'aspect-[3/4]' : 'aspect-[4/3]',
            )}
            style={
              uploaded ? { backgroundImage: `url(${design.frameSvgUrl})` } : undefined
            }
          >
            {!uploaded && (
              <CertificateFrameOrnament frame={design.frame} accent={design.accent} />
            )}

            {guides.x && (
              <span className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-[var(--cares-primary)]" />
            )}
            {guides.y && (
              <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-[var(--cares-primary)]" />
            )}

            {design.images.map((image) => (
              <CertificateImageBox
                key={image.id}
                image={image}
                selected={selectedImage === image.id}
                onSelect={() => setSelectedImage(image.id)}
                onDragStart={startImageDrag(image)}
                onResizeStart={startImageResize(image)}
                onShape={(shape: CertificateImageShape) =>
                  patchImage(image.id, { shape })
                }
                onBringToFront={() =>
                  onImagesChange(bringToFront(design.images, image.id))
                }
                onSendToBack={() => onImagesChange(sendToBack(design.images, image.id))}
                onRemove={() =>
                  onImagesChange(design.images.filter((one) => one.id !== image.id))
                }
              />
            ))}

            {visible.map((id) => {
              const position = design.layout[id]
              const height = elementHeight(design, id)
              const isSelected = selected === id

              return (
                <div
                  key={id}
                  role="button"
                  tabIndex={0}
                  aria-label={
                    id === 'qr'
                      ? `${CERTIFICATE_ELEMENT_LABELS[id]} — drag to position, plus or minus to resize`
                      : `${CERTIFICATE_ELEMENT_LABELS[id]} — drag to position`
                  }
                  aria-pressed={isSelected}
                  onPointerDown={(event) => {
                    setSelectedImage(null)
                    startDrag(id)(event)
                  }}
                  onKeyDown={onKeyDown(id)}
                  onFocus={() => setSelected(id)}
                  onPointerEnter={() => setHovered(id)}
                  onPointerLeave={() => setHovered((one) => (one === id ? null : one))}
                  className={cn(
                    // No padding: the box wraps text like the printed sheet; ring is offset, not inset.
                    'absolute -translate-x-1/2 -translate-y-1/2 cursor-move rounded-md ring-offset-2 outline-none',
                    (dragging === id || resizing === id) && 'opacity-90',
                    isSelected
                      ? 'ring-2 ring-[var(--cares-primary)]'
                      : 'hover:ring-1 hover:ring-gray-300',
                  )}
                  style={{
                    left: `${position.x}%`,
                    top: `${position.y}%`,
                    // The seal draws itself at its own diameter.
                    width: id === 'seal' ? 'auto' : `${elementWidth(design, id)}%`,
                    height: height === undefined ? 'auto' : `${height}%`,
                  }}
                >
                  {isSelected && (
                    <span className="absolute -top-5 left-1/2 -translate-x-1/2 rounded bg-gray-900 px-1.5 py-0.5 text-[10px] whitespace-nowrap text-white tabular-nums">
                      {CERTIFICATE_ELEMENT_LABELS[id]} · {position.x.toFixed(0)}%,{' '}
                      {position.y.toFixed(0)}%
                      {id === 'qr' && ` · ${qrSize}% wide`}
                    </span>
                  )}
                  <CertificateBlockContent
                    id={id}
                    design={design}
                    title={title}
                    fixedHeight={height !== undefined}
                  />

                  {/* Grips also show on hover, so an edge is grabbable before selecting. */}
                  {(isSelected || hovered === id || resizing === id) &&
                    (isTextElement(id) ? BLOCK_HANDLES : QR_HANDLES).map((handle) => (
                      <span
                        key={handle.id}
                        role="presentation"
                        onPointerDown={
                          isTextElement(id) ? startBoxResize(id, handle) : startQrResize(handle)
                        }
                        className={cn(
                          'absolute rounded-full border border-white bg-[var(--cares-primary)]',
                          handle.className,
                        )}
                      />
                    ))}
                </div>
              )
            })}
          </div>

          <CertificateRuler orientation="vertical" marker={marker?.y} />

          <span />
          <CertificateRuler orientation="horizontal" marker={marker?.x} />
          <span />
        </div>
      </div>
    </div>
  )
}
