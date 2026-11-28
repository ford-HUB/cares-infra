import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { getFontEmbedCSS, toJpeg } from 'html-to-image'
import { jsPDF } from 'jspdf'
import { CertificateCanvas } from '../components/certificate-templates/ui/certificate-canvas'
import {
  CERTIFICATE_SHEET_JPEG_QUALITY,
  CERTIFICATE_SHEET_PAGE_PT,
  CERTIFICATE_SHEET_PIXEL_RATIO,
  CERTIFICATE_SHEET_RENDER_WIDTH_PX,
} from '../constants/deployed-certificates'
import type {
  CertificateRecipient,
  DeployedCertificate,
} from '../types/deployed-certificate'

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

/** Two frames: one for the effects that fit text to its box, one for the resize they cause. */
async function settle(node: HTMLElement) {
  await nextFrame()
  await nextFrame()
  await Promise.all(
    [...node.querySelectorAll('img')].map((image) => image.decode().catch(() => undefined)),
  )
}

/**
 * One page per recipient, drawn from the deployment's frozen design and filled
 * with the words the server put on that person's sheet. Captured as pixels,
 * like the app's PDF, so nothing re-flows.
 */
export async function exportCertificateSheetsPdf(
  deployment: DeployedCertificate,
  recipients: CertificateRecipient[],
  onProgress?: (done: number, total: number) => void,
) {
  const { orientation } = deployment
  const [pageWidth, pageHeight] = CERTIFICATE_SHEET_PAGE_PT[orientation]

  const host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  Object.assign(host.style, {
    position: 'fixed',
    top: '0',
    left: '-10000px',
    width: `${CERTIFICATE_SHEET_RENDER_WIDTH_PX[orientation]}px`,
    pointerEvents: 'none',
  })
  document.body.appendChild(host)
  const root = createRoot(host)

  try {
    await document.fonts.ready

    const pdf = new jsPDF({
      orientation,
      unit: 'pt',
      format: [pageWidth, pageHeight],
      compress: true,
    })
    pdf.setProperties({
      title: `${deployment.templateName} — ${deployment.event.name}`,
      subject: deployment.reference,
      author: 'CARES',
    })

    let fontEmbedCSS: string | undefined

    for (const [index, recipient] of recipients.entries()) {
      flushSync(() =>
        root.render(
          <CertificateCanvas
            variant="full"
            design={deployment.design}
            orientation={orientation}
            title={deployment.templateName}
            fill={recipient.fill}
          />,
        ),
      )

      const sheet = host.querySelector<HTMLElement>('[data-certificate-sheet]')
      if (!sheet) throw new Error('The certificate sheet could not be drawn')
      await settle(sheet)

      // Every page shares one design, so the faces are gathered once.
      fontEmbedCSS ??= await getFontEmbedCSS(sheet)

      const image = await toJpeg(sheet, {
        pixelRatio: CERTIFICATE_SHEET_PIXEL_RATIO,
        quality: CERTIFICATE_SHEET_JPEG_QUALITY,
        backgroundColor: '#ffffff',
        fontEmbedCSS,
        // The preview's card chrome doesn't belong on paper.
        style: { borderRadius: '0', boxShadow: 'none' },
      })

      if (index > 0) pdf.addPage([pageWidth, pageHeight], orientation)
      pdf.addImage(image, 'JPEG', 0, 0, pageWidth, pageHeight, undefined, 'FAST')
      onProgress?.(index + 1, recipients.length)
    }

    pdf.save(`${deployment.reference}-certificates.pdf`)
  } finally {
    root.unmount()
    host.remove()
  }
}
